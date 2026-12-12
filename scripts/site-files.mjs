import { readFile, access } from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";

export const pages = [
  "index.html",
  "about.html",
  "pricing.html",
  "photos.html",
  "faqs.html",
  "contact.html",
  "apply.html",
  "apply-success.html",
  "404.html",
  "docs/index.html",
];

const roomPrices = [500, 750];
const pricePages = new Set([
  "index.html",
  "pricing.html",
  "faqs.html",
  "contact.html",
  "apply.html",
  "docs/index.html",
]);

function validatePrices(page, html) {
  const body = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
  for (const amount of roomPrices) {
    assert.ok(body.includes("$" + amount), `${page}: missing $${amount} monthly rent`);
  }
  if (page === "pricing.html") {
    const totals = [...body.matchAll(/<output\b[^>]*data-base="(\d+)"[^>]*>\s*\$(\d+)/g)];
    assert.deepEqual(
      totals.map(([, base]) => Number(base)),
      roomPrices,
      "Calculator base rents",
    );
    assert.deepEqual(
      totals.map(([, , shown]) => Number(shown)),
      roomPrices,
      "Calculator initial totals",
    );
  }
  if (page === "index.html") {
    const data = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.deepEqual(
      data.makesOffer.map((entry) => entry.priceSpecification.price),
      roomPrices,
      "Structured room prices",
    );
  }
}

// Every URL an element can load, including the responsive image candidates.
const references = (html) => [
  ...[...html.matchAll(/\b(href|src|poster)="([^"]+)"/g)].map(([, attribute, raw]) => [attribute, raw]),
  ...[...html.matchAll(/\bsrcset="([^"]+)"/g)].flatMap(([, list]) =>
    list.split(",").map((candidate) => ["srcset", candidate.trim().split(/\s+/)[0]]),
  ),
];

// Follow only public page references so dependencies, source files, and unused
// media cannot accidentally end up in the deployable output.
export async function validateSite() {
  const files = new Set(pages);
  const targets = new Map();
  const fragments = [];
  for (const page of pages) {
    const html = await readFile(page, "utf8");
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, `${page}: expected one primary heading`);
    assert.match(html, /<html lang="en">/, `${page}: missing page language`);
    assert.match(html, /name="viewport"/, `${page}: missing mobile viewport`);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
    assert.equal(new Set(ids).size, ids.length, `${page}: duplicate IDs`);
    targets.set(page, new Set(ids));
    assert.match(html, /property="og:image"/, `${page}: missing social image`);
    assert.match(
      html,
      /rel="canonical"|name="robots" content="noindex"/,
      `${page}: needs a canonical URL or noindex`,
    );
    for (const [attribute, raw] of references(html)) {
      if (/^(?:https?:|mailto:|tel:|data:)/.test(raw)) continue;
      const [pathname, fragment] = raw.split("#");
      if (!pathname && fragment) {
        assert.ok(ids.includes(fragment), `${page}: missing fragment ${fragment}`);
        continue;
      }
      let asset = path.normalize(
        path.join(
          pathname.startsWith("/") ? "" : path.dirname(page),
          decodeURIComponent(pathname.split("?")[0]),
        ),
      );
      if (asset.startsWith("/")) asset = asset.slice(1);
      if (asset === "" || asset.endsWith("/")) asset = path.join(asset, "index.html");
      assert.ok(!asset.startsWith(".."), `${page}: reference outside public root`);
      await access(asset).catch(() => {
        throw new Error(`${page}: missing ${attribute}="${raw}"`);
      });
      if (fragment) fragments.push({ page, asset, fragment });
      files.add(asset);
    }
    assert.doesNotMatch(html, /\$(?:550|800)\b/, `${page}: stale room price`);
    if (pricePages.has(page)) validatePrices(page, html);
  }
  // Check references to other pages and symbols in the shared SVG sprite.
  const sprite = await readFile("img/icons.svg", "utf8");
  targets.set("img/icons.svg", new Set([...sprite.matchAll(/\bid="([^"]+)"/g)].map(([, id]) => id)));
  for (const { page, asset, fragment } of fragments) {
    assert.ok(targets.get(asset)?.has(fragment), `${page}: missing ${asset}#${fragment}`);
  }
  const css = await readFile("css/site.css", "utf8");
  for (const [, url] of css.matchAll(/url\(["']?([^)"']+)["']?\)/g)) {
    const asset = path.join("css", url.split(/[?#]/)[0]);
    assert.ok(!asset.startsWith(".."), "Stylesheet reference outside public root");
    files.add(asset);
  }
  const application = await readFile("apply.html", "utf8");
  assert.match(application, /action="https:\/\/formsubmit\.co\/bellevueranchhouse@gmail\.com"/);
  assert.match(application, /method="POST"/);
  assert.match(
    application,
    /name="_next"\s+value="https:\/\/www\.bellevueranchhouse\.com\/apply-success\.html"/,
  );
  for (const name of [
    "_subject",
    "_template",
    "_next",
    "_honey",
    "room_preference",
    "move_in_date",
    "first_name",
    "middle_name",
    "last_name",
    "dob",
    "email",
    "phone",
    "current_address",
    "school",
    "student_status",
    "major_program",
    "employment_status",
    "cosigner_name",
    "cosigner_email",
    "cosigner_phone",
    "relationship",
    "emergency_name",
    "emergency_phone",
    "additional_notes",
    "certify",
  ]) {
    assert.ok(application.includes(`name="${name}"`), `Application missing ${name}`);
  }
  for (const [, id] of application.matchAll(/<(?:input|select|textarea)\b[^>]*\bid="([^"]+)"/g)) {
    assert.ok(application.includes(`for="${id}"`), `Application field ${id} needs a label`);
  }
  assert.match(application, /Regular Bedroom \(\$500/);
  assert.match(application, /Master Bedroom \(\$750/);
  for (const file of [
    "css/site.css",
    "js/site.js",
    "robots.txt",
    "sitemap.xml",
    "img/social-card.jpg",
    "fonts/dm-sans-OFL.txt",
    "fonts/dm-serif-OFL.txt",
    "img/lucide-LICENSE.txt",
  ])
    files.add(file);
  await Promise.all([...files].map((file) => access(file)));
  console.log(`Validated ${pages.length} pages, application fields, prices, and ${files.size} public files.`);
  return files;
}
