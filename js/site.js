(() => {
  "use strict";

  const params = new URLSearchParams(location.search);
  const rooms = { regular: "Regular Bedroom", master: "Master Bedroom" };
  const preference = params.get("room");
  const selectedRoom = Object.hasOwn(rooms, preference) ? preference : "";

  const toggle = document.querySelector("[data-menu-toggle]");
  const menu = document.getElementById("site-menu");
  const header = toggle.closest("header");
  const setMenu = (open) => toggle.setAttribute("aria-expanded", String(open));
  toggle.hidden = false;
  toggle.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));
  menu.addEventListener("click", () => setMenu(false));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      setMenu(false);
      toggle.focus();
    }
  });
  for (const type of ["click", "focusin"]) {
    document.addEventListener(type, (event) => {
      if (!menu.contains(event.target) && !toggle.contains(event.target)) setMenu(false);
    });
  }
  matchMedia("(min-width: 1001px)").addEventListener("change", () => setMenu(false));
  document.querySelector("[data-current-year]").textContent = new Date().getFullYear();

  // Use native modal focus handling and Escape, plus a click outside to dismiss.
  function setupDialog(dialog) {
    dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const { left, top, right, bottom } = dialog.getBoundingClientRect();
      if (event.clientX < left || event.clientY < top || event.clientX > right || event.clientY > bottom)
        dialog.close();
    });
  }

  function photoControls(element, move) {
    element.querySelector("[data-prev]").addEventListener("click", () => move(-1));
    element.querySelector("[data-next]").addEventListener("click", () => move(1));
    element.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        move(event.key === "ArrowLeft" ? -1 : 1);
      }
    });
    let start;
    element.addEventListener(
      "touchstart",
      (event) => {
        start = event.touches.length === 1 ? event.touches[0] : null;
      },
      { passive: true },
    );
    element.addEventListener(
      "touchend",
      (event) => {
        if (!start) return;
        const touch = event.changedTouches[0];
        const distance = touch.clientX - start.clientX;
        if (Math.abs(distance) > Math.max(48, 2 * Math.abs(touch.clientY - start.clientY))) {
          move(distance < 0 ? 1 : -1);
        }
        start = null;
      },
      { passive: true },
    );
  }

  const hero = document.querySelector("[data-slideshow]");
  if (hero) {
    const slides = [...hero.querySelectorAll("[data-slide]")];
    const dots = hero.querySelectorAll(".slide-dots button");
    let active = 0;
    const showPhoto = (next) => {
      active = (next + slides.length) % slides.length;
      slides.forEach((slide, index) => {
        slide.hidden = index !== active;
        dots[index].setAttribute("aria-pressed", String(index === active));
      });
      hero.querySelector("[data-slide-status]").textContent =
        active + 1 + " of " + slides.length + ". " + slides[active].alt;
    };
    photoControls(hero, (direction) => showPhoto(active + direction));
    dots.forEach((dot, index) => dot.addEventListener("click", () => showPhoto(index)));
    hero.querySelector(".hero-controls").hidden = false;
  }
  const tour = document.querySelector("[data-tour-modal]");
  if (tour?.showModal) {
    setupDialog(tour);
    const video = tour.querySelector("video");
    document.querySelector("[data-play-tour]").addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      tour.showModal();
      // Native controls remain available if the device blocks playback.
      video.play().catch(() => {});
    });
    tour.addEventListener("close", () => video.pause());
  }

  const budget = document.querySelector("[data-budget]");
  if (budget) {
    const fields = [...budget.querySelectorAll("input")];
    const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
    const calculate = () => {
      const invalid = fields.some((field) => !field.validity.valid);
      const entered = fields.filter((field) => field.value !== "");
      const cents = entered.reduce((sum, field) => sum + Math.round(field.valueAsNumber * 100), 0);
      budget.querySelector(".error").hidden = !invalid;
      budget.querySelectorAll("output").forEach((total) => {
        const amount = Number(total.dataset.base) + cents / 100;
        total.value = invalid ? "—" : money.format(amount).replace(/\.00$/, "");
      });
      budget.querySelector("[data-estimate]").textContent = invalid
        ? ""
        : [
            "Showing rent only. Blank bills are excluded.",
            "Includes rent and one bill. The blank bill is excluded.",
            "Includes rent and your two estimates. Actual bills may vary.",
          ][entered.length];
    };
    budget.hidden = false;
    budget.addEventListener("input", calculate);
    budget.querySelector("[data-reset-budget]").addEventListener("click", () => {
      fields.forEach((field) => {
        field.value = "";
      });
      calculate();
      fields[0].focus();
    });
    calculate();
  }

  const gallery = document.querySelector("#gallery");
  if (gallery) {
    const filters = [...gallery.querySelectorAll("[data-gallery-filter]")];
    const items = [...gallery.querySelectorAll("[data-gallery-item]")];
    const viewer = document.querySelector("[data-gallery-modal]");
    const image = viewer.querySelector("[data-large]");
    let activeItems, index;

    const filterPhotos = (value) => {
      filters.forEach((button) => {
        button.setAttribute("aria-pressed", String(button.dataset.galleryFilter === value));
      });
      items.forEach((item) => {
        item.hidden = value !== "all" && !item.dataset.category.split(" ").includes(value);
      });
      activeItems = items.filter((item) => !item.hidden);
      gallery.querySelector("[data-gallery-count]").textContent =
        activeItems.length + (activeItems.length === 1 ? " photo" : " photos");
    };
    const initial = selectedRoom || params.get("space");
    filterPhotos(filters.some((button) => button.dataset.galleryFilter === initial) ? initial : "all");
    gallery.querySelector(".gallery-tools").hidden = false;
    filters.forEach((button) =>
      button.addEventListener("click", () => {
        const value = button.dataset.galleryFilter;
        filterPhotos(value);
        const url = new URL(location.href);
        url.searchParams.delete("room");
        url.searchParams.delete("space");
        if (value !== "all") url.searchParams.set(Object.hasOwn(rooms, value) ? "room" : "space", value);
        history.replaceState(null, "", url);
      }),
    );

    if (viewer.showModal) {
      setupDialog(viewer);
      const display = () => {
        const item = activeItems[index];
        image.alt = item.querySelector("img").alt;
        image.src = item.href;
        viewer.querySelector("[data-caption]").textContent = item.textContent.trim();
        viewer.querySelector("[data-position]").textContent = index + 1 + " of " + activeItems.length;
      };
      items.forEach((item) =>
        item.addEventListener("click", (event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          index = activeItems.indexOf(item);
          display();
          // WebKit doesn't always focus a link on tap. Give the dialog a return target.
          item.focus({ preventScroll: true });
          viewer.showModal();
        }),
      );
      photoControls(viewer, (direction) => {
        index = (index + direction + activeItems.length) % activeItems.length;
        display();
      });
      viewer.addEventListener("close", () => image.removeAttribute("src"));
    }
  }

  // Search only the published questions, answers and their synonyms.
  const faqList = document.querySelector("[data-faq-list]");
  if (faqList) {
    const search = document.querySelector("#faq-search");
    const groups = [...faqList.querySelectorAll("[data-group]")];
    const topics = [...document.querySelectorAll("[data-topic]")];
    const clear = document.querySelector("[data-clear-faq]");
    const normalize = (value) =>
      value
        .toLowerCase()
        .replace(/wi[\s-]?fi/g, "wifi")
        .replace(/co[\s-]?sign/g, "cosign")
        .replace(/cat[\s-]?tracks/g, "cattracks")
        .replace(/cat[\s-]?card/g, "catcard")
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
    const entries = [...faqList.querySelectorAll("details")].map((item) => ({
      item,
      group: item.closest("[data-group]").dataset.group,
      question: normalize(item.querySelector("summary").textContent),
      text: normalize(
        item.querySelector("summary").textContent +
          " " +
          item.querySelector(".answer").textContent +
          " " +
          item.dataset.terms,
      ),
    }));
    let topic = "all";
    const update = () => {
      const query = normalize(search.value);
      const terms = query
        .split(" ")
        .filter(
          (word) =>
            word &&
            !/^(a|an|and|at|are|be|can|do|does|for|from|get|has|have|how|i|in|is|it|me|much|my|of|on|or|the|there|this|to|what|when|where|which|will|with|you|20\d{2})$/.test(
              word,
            ),
        );
      // "Spring 2027" should lead to the availability answer, without promising an opening.
      if (!terms.length && /\b20\d{2}\b/.test(query)) terms.push("openings");
      const direct = query.length >= 8 && entries.some(({ question }) => question.startsWith(query));
      // Prefer whole words (car vs. CatCard), with partial matches as the visitor types.
      const wholeWords = ({ text }) => terms.every((term) => (" " + text + " ").includes(" " + term + " "));
      const exact = entries.some(wholeWords);
      let count = 0;
      for (const entry of entries) {
        const { item, group, question, text } = entry;
        const matches = direct
          ? question.startsWith(query)
          : exact
            ? wholeWords(entry)
            : terms.every((term) => text.includes(term));
        item.hidden = (topic !== "all" && group !== topic) || !matches;
        if (!item.hidden) count++;
      }
      groups.forEach((group) => {
        group.hidden = !group.querySelector("details:not([hidden])");
      });
      topics.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.topic === topic)));
      document.querySelector("[data-count]").textContent = count + (count === 1 ? " question" : " questions");
      clear.hidden = topic === "all" && !search.value;
      document.querySelector(".faq-empty").hidden = count !== 0;
    };
    const reset = () => {
      search.value = "";
      topic = "all";
      update();
    };
    topics.forEach((button) =>
      button.addEventListener("click", () => {
        topic = button.dataset.topic;
        search.value = "";
        update();
        if (faqList.getBoundingClientRect().top < header.offsetHeight) {
          document.querySelector(".faq-search").scrollIntoView();
        }
      }),
    );
    clear.addEventListener("click", () => {
      reset();
      search.focus();
    });
    search.addEventListener("input", () => {
      topic = "all";
      update();
    });
    document.querySelector(".faq-search").hidden = false;
    document.querySelector(".topic-controls").hidden = false;
    update();
    window.addEventListener("hashchange", reset);
  }

  function openAnswer() {
    const answer = document.getElementById(location.hash.slice(1));
    if (answer instanceof HTMLDetailsElement) {
      answer.open = true;
      answer.scrollIntoView();
    }
  }
  openAnswer();
  window.addEventListener("hashchange", openAnswer);

  // The inquiry stays on the page until the visitor opens their own email app.
  const composer = document.querySelector("[data-compose]");
  if (composer) {
    const address = "bellevueranchhouse@gmail.com";
    const subject = composer.querySelector("#topic");
    const room = composer.querySelector("#room");
    const move = composer.querySelector("#move");
    const question = composer.querySelector("#question");
    const opening = composer.querySelector("#opening");
    const email = composer.querySelector("[data-email-draft]");
    const feedback = composer.querySelector("[data-message-feedback]");
    const manual = composer.querySelector("[data-manual-copy]");
    const message = () => [opening.textContent, question.value.trim()].filter(Boolean).join("\n\n");
    const copyAddress = document.querySelector("[data-copy-address]");
    const addressFeedback = document.querySelector("[data-address-feedback]");
    const application = document.querySelector("[data-apply-link]");
    const topic = params.get("topic");
    if ([...subject.options].some((option) => option.value === topic)) subject.value = topic;
    room.value = selectedRoom;

    function draft() {
      const which = room.value ? "a " + room.value + " bedroom" : "either room type";
      const when = move.value.trim() ? " and would like to move in around " + move.value.trim() : "";
      const prompts = {
        availability: when
          ? "Which rooms are available for my dates?"
          : "What are the next available move-in dates?",
        tour: "How can I arrange a tour of the house?",
        costs: "Could you share recent utility and internet costs, the deposit, and any screening fees?",
        parking: "What parking is available at the house, and are there any restrictions?",
        application: "Could you help me with my rental application?",
        question: "I have a question about the house.",
      };
      opening.textContent =
        "Hi, I’m interested in " + which + " at Bellevue Ranch House" + when + ". " + prompts[subject.value];
      const title = subject.selectedOptions[0].textContent + " — Bellevue Ranch House";
      email.href =
        "mailto:" +
        address +
        "?subject=" +
        encodeURIComponent(title) +
        "&body=" +
        encodeURIComponent(message());
      application.href = room.value ? "apply.html?room=" + room.value : "apply.html";
      header.querySelector(".nav-apply").href = application.href;
      feedback.textContent = "";
      manual.hidden = true;
    }
    composer.addEventListener("input", draft);
    composer.querySelector("[data-copy-message]").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(message());
        feedback.textContent = "Message copied. Paste it into your email to " + address + ".";
      } catch {
        feedback.textContent = "Copy the selected message below.";
        manual.hidden = false;
        manual.value = message();
        manual.focus();
        manual.select();
      }
    });
    copyAddress.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(address);
        addressFeedback.textContent = "Email address copied.";
      } catch {
        addressFeedback.textContent = "Select the email address above to copy it.";
      }
    });
    draft();
    copyAddress.hidden = false;
    composer.hidden = false;
  }

  const form = document.querySelector("[data-application-form]");
  if (form) {
    const steps = [...form.querySelectorAll(".form-step")];
    const last = steps.length - 1;
    const back = form.querySelector("[data-back]");
    const submitLabel = form.querySelector("[data-next-step] span");
    const review = form.querySelector("[data-review]");
    const fields = (step) => [...step.querySelectorAll("input,select,textarea")];
    let current = 0;
    let editing = false;

    if (selectedRoom) form.elements.room_preference.value = rooms[selectedRoom];
    const today = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Los_Angeles" });
    form.elements.move_in_date.min = today;
    form.elements.dob.max = today;

    // Rebuild the review from the form itself. No application fields are stored.
    function summarize() {
      review.replaceChildren();
      for (const [index, step] of steps.slice(0, last).entries()) {
        const title = document.createElement("h3");
        title.textContent = step.querySelector("h2").textContent;
        const edit = document.createElement("button");
        edit.type = "button";
        edit.textContent = "Edit";
        edit.className = "text-link";
        edit.setAttribute("aria-label", "Edit " + title.textContent);
        edit.addEventListener("click", () => {
          editing = true;
          showStep(index);
        });
        const heading = document.createElement("div");
        heading.append(title, edit);
        const list = document.createElement("dl");
        for (const field of fields(step)) {
          if (!field.value.trim()) continue;
          const label = document.createElement("dt");
          label.textContent = field.labels[0].textContent.replace(" *", "");
          const value = document.createElement("dd");
          value.textContent = field.selectedOptions
            ? field.selectedOptions[0].textContent.trim()
            : field.value.trim();
          list.append(label, value);
        }
        review.append(heading, list);
      }
    }

    function showStep(index, focus = true) {
      current = index;
      steps.forEach((step, i) => {
        step.hidden = index !== i;
      });
      if (index === last) summarize();
      form.querySelector("progress").value = index + 1;
      form.querySelector("[data-step-count]").textContent = "Step " + (index + 1) + " of " + steps.length;
      back.hidden = !index || editing;
      submitLabel.textContent =
        index === last
          ? "Submit application"
          : editing || index === last - 1
            ? "Review application"
            : "Continue";
      if (focus) {
        steps[index].querySelector("h2").focus({ preventScroll: true });
        form.scrollIntoView({ block: "start" });
      }
    }

    function validStep(index) {
      for (const field of fields(steps[index])) {
        field.setCustomValidity(
          field.required && field.value && !field.value.trim() ? "Enter a value other than spaces." : "",
        );
        if (!field.validity.valid) {
          if (index !== current) showStep(index);
          field.setAttribute("aria-invalid", "true");
          field.reportValidity();
          return false;
        }
      }
      return true;
    }

    back.addEventListener("click", () => showStep(current - 1));
    form.addEventListener("input", (event) => {
      event.target.setCustomValidity("");
      event.target.removeAttribute("aria-invalid");
      if (event.target !== form.elements.certify) form.elements.certify.checked = false;
    });
    form.addEventListener("submit", (event) => {
      if (current !== last) {
        event.preventDefault();
        if (!validStep(current)) return;
        showStep(editing ? last : current + 1);
        editing = false;
        return;
      }
      // A hidden earlier field may have changed through browser autofill.
      for (let i = 0; i <= last; i++) {
        if (!validStep(i)) {
          event.preventDefault();
          return;
        }
      }
    });
    // With scripts off, all sections are visible and use normal HTML validation.
    form.noValidate = true;
    form.querySelector(".form-progress").hidden = false;
    review.hidden = false;
    showStep(0, false);
  }
})();
