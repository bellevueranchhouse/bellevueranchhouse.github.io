# Bellevue Ranch House

Static student housing website for GitHub Pages. Pages are authored directly in the repository root; shared styles and interactions live in `css/site.css` and `js/site.js`.

## Preview and validate

- `npm run dev` starts a local preview at http://127.0.0.1:4173 (Python 3 required).
- `npm test` checks JavaScript syntax, public assets, page fragments, SVG symbols, page structure, room prices, calculator defaults, and application fields.
- `npm run images` regenerates responsive WebP copies of the photos in `img/opt/` (requires `cwebp`, e.g. `brew install webp`). Run it after adding or replacing a photo in `img/house/`, then reference the `img/opt/` files with `srcset`.
- `npm run build` validates and copies only referenced public files into `dist/` for static hosting. Node 20+ is sufficient; no dependency installation or CSS compilation is required.

GitHub Pages publishes the repository root on `master`. The generated `dist/` is a standalone copy for testing and alternative static hosting. Keep test artifacts and private data out of version control.

## Content

Regular bedrooms cost **$500/month** and master bedrooms cost **$750/month**. Tenants split utilities equally and arrange internet separately. Update the home, pricing, FAQ, contact, application, and resources pages together, including the home page's structured data, social preview, calculator defaults and price checks in `scripts/site-files.mjs`.

- Use `?room=regular` or `?room=master` on the photos, contact and application pages to preserve a room choice.
- Each FAQ is a native `details` element with a stable ID, so links such as `faqs.html#cosigner` open the answer. Add search synonyms to `data-terms` and keep answers usable without JavaScript.
- The budget tool adds only the visitor's own share of monthly bills. Leave unconfirmed expenses blank.
- Contact drafts open in the visitor's email app. Copying a draft or opening the app does not send it.

Pages serve the WebP copies in `img/opt/`; the originals in `img/house/` and `img/bvr-hero.jpg` stay as the source files. The phone walkthrough on the photos page is `img/bellevue-ranch-house-tour.mp4` (it shows a bedroom, closet, and bathrooms only). `img/social-card.jpg` is the link-preview image used by the Open Graph tags on every page.

## SEO and hosting

Each page has a canonical URL on `https://www.bellevueranchhouse.com/` plus Open Graph tags; `apply-success.html` and `404.html` are `noindex`. `robots.txt` and `sitemap.xml` live at the root — add new pages to both `sitemap.xml` and the `pages` list in `scripts/site-files.mjs`. `404.html` uses root-relative URLs because GitHub Pages serves it for any missing path.

The site serves DM Sans and DM Serif Display from `fonts/` and uses the shared Lucide sprite in `img/icons.svg`. Include the license files alongside these assets. The house and sunrise mark is `img/ranch.svg`. Update the CSS and JavaScript version query strings together when publishing changes to shared files.

Commute facts, the seven Fall 2026 CatTracks source schedules, and the September 26 image correction are documented in [site update notes](docs/SITE_UPDATES.md). The current campus artwork is `img/campus-connection.png`; its edit prompt is in [the image log](output/imagegen/campus-connection.md). Keep the approximately six-minute **drive** separate from bus timetable ranges. After replacing this artwork, run `npm run images` and update its cache version in `about.html`.

## Applications

The online form uses FormSubmit and sends to `bellevueranchhouse@gmail.com` with the existing `apply-success.html` redirect. JavaScript provides five steps, validation and a review screen. With JavaScript disabled, the page shows the entire form with native browser validation. The site does not store applicant details in browser storage. Live delivery depends on FormSubmit activation and service availability. Intercept test submissions locally to avoid sending fabricated applications. The legacy paper form asks for sensitive information. Keep the instructions for secure transfer beside both download links.

Current availability, move-in amounts, and lease terms require landlord confirmation. The site does not invent vacancy counts or make bookings.

## Browser checks before publishing

1. At desktop and phone widths, open the menu, view each home slide, play and close the video, and follow the quick links to pricing and campus directions.
2. Follow both room cards to the matching photos. Try the filters, arrow keys, a swipe and Escape. Confirm that focus returns to the thumbnail.
3. Enter both bills, invalid amounts and a blank value. Reset the estimate. Search the FAQ for Wi-Fi, CatCard, a semester and an unknown phrase.
4. Check the selected room and date in a contact draft without sending it. Verify the copy fallback and both PDF links.
5. With the form request intercepted, check required fields, Back, the review screen, an edited answer and the submission redirect. Check the navigation, gallery, FAQs and complete form with scripts disabled.
