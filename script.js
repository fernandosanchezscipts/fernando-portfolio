const header = document.querySelector(".site-header");
const menuButton = document.querySelector(".menu-toggle");
const mobileMenu = document.querySelector(".mobile-menu");
const mobileLinks = document.querySelectorAll(".mobile-menu a");
const year = document.querySelector("#year");

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

if (year) {
  year.textContent = new Date().getFullYear();
}

// ---------- Mobile menu ----------

function closeMenu() {
  if (!menuButton || !mobileMenu) return;
  menuButton.setAttribute("aria-expanded", "false");
  mobileMenu.classList.remove("open");
  header?.classList.remove("menu-visible");
  document.body.classList.remove("menu-open");
}

function toggleMenu() {
  if (!menuButton || !mobileMenu) return;
  const isOpen = menuButton.getAttribute("aria-expanded") === "true";
  menuButton.setAttribute("aria-expanded", String(!isOpen));
  mobileMenu.classList.toggle("open", !isOpen);
  header?.classList.toggle("menu-visible", !isOpen);
  document.body.classList.toggle("menu-open", !isOpen);
}

menuButton?.addEventListener("click", toggleMenu);
mobileLinks.forEach((link) => link.addEventListener("click", closeMenu));

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeMenu();
});

window.addEventListener("resize", () => {
  if (window.innerWidth > 880) closeMenu();
});

// ---------- Header state and reading progress ----------

const progressBar = document.querySelector(".scroll-progress span");
let scrollQueued = false;

function updateScroll() {
  scrollQueued = false;
  header?.classList.toggle("scrolled", window.scrollY > 18);
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
  progressBar?.style.setProperty("--progress", progress.toFixed(4));
}

function queueScroll() {
  if (scrollQueued) return;
  scrollQueued = true;
  requestAnimationFrame(updateScroll);
}

window.addEventListener("scroll", queueScroll, { passive: true });
window.addEventListener("resize", queueScroll);
updateScroll();

// ---------- Reveal on scroll ----------

const revealItems = document.querySelectorAll(".reveal");

if (window.location.hash || reducedMotion || !("IntersectionObserver" in window)) {
  revealItems.forEach((item) => item.classList.add("visible"));
} else {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
  );

  revealItems.forEach((item) => revealObserver.observe(item));
}

// ---------- Highlight the nav link for the section in view ----------

const navLinks = document.querySelectorAll('.desktop-nav a[href^="#"]');
const spySections = document.querySelectorAll("main > section[id]");

if (navLinks.length && "IntersectionObserver" in window) {
  const setCurrent = (id) => {
    navLinks.forEach((link) => {
      if (link.getAttribute("href") === `#${id}`) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  };

  const spy = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setCurrent(entry.target.id);
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );

  spySections.forEach((section) => spy.observe(section));
}

// ---------- Pointer effects (desktop only) ----------

function trackPointer(element, onMove, onLeave) {
  let frame = 0;
  let lastEvent = null;
  element.addEventListener("pointermove", (event) => {
    lastEvent = event;
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      onMove(lastEvent);
    });
  });
  if (onLeave) {
    element.addEventListener("pointerleave", () => {
      cancelAnimationFrame(frame);
      frame = 0;
      onLeave();
    });
  }
}

if (finePointer) {
  // Dot grid in the hero that lights up around the cursor.
  const hero = document.querySelector(".hero");
  if (hero && !reducedMotion) {
    trackPointer(
      hero,
      (event) => {
        const rect = hero.getBoundingClientRect();
        const headerHeight = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 78;
        const gridLeft = rect.left + rect.width / 2 - window.innerWidth / 2;
        hero.style.setProperty("--sx", `${event.clientX - gridLeft}px`);
        hero.style.setProperty("--sy", `${event.clientY - rect.top + headerHeight}px`);
        hero.classList.add("is-lit");
      },
      () => hero.classList.remove("is-lit")
    );
  }

  // Soft glow that follows the cursor across cards.
  document
    .querySelectorAll(".capabilities > li, .project-card-copy, .featured-project-copy, .timeline-item.current, .skills-panel")
    .forEach((card) => {
      card.classList.add("has-spotlight");
      trackPointer(card, (event) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${event.clientX - rect.left}px`);
        card.style.setProperty("--my", `${event.clientY - rect.top}px`);
      });
    });

  if (!reducedMotion) {
    // Depth in the featured project previews.
    document.querySelectorAll(".morales-preview, .cbc-preview").forEach((preview) => {
      trackPointer(
        preview,
        (event) => {
          const rect = preview.getBoundingClientRect();
          preview.style.setProperty("--px", (((event.clientX - rect.left) / rect.width) * 2 - 1).toFixed(3));
          preview.style.setProperty("--py", (((event.clientY - rect.top) / rect.height) * 2 - 1).toFixed(3));
        },
        () => {
          preview.style.setProperty("--px", "0");
          preview.style.setProperty("--py", "0");
        }
      );
    });

    // Buttons that lean toward the cursor.
    document.querySelectorAll(".hero-actions .button, .contact-actions .button, .nav-cta").forEach((button) => {
      trackPointer(
        button,
        (event) => {
          const rect = button.getBoundingClientRect();
          const x = event.clientX - (rect.left + rect.width / 2);
          const y = event.clientY - (rect.top + rect.height / 2);
          button.style.translate = `${(x * 0.14).toFixed(1)}px ${(y * 0.28).toFixed(1)}px`;
        },
        () => {
          button.style.translate = "";
        }
      );
    });
  }
}

// ---------- Toast ----------

const toast = document.querySelector(".toast");
const toastText = toast?.querySelector(".toast-text");
let toastTimer = 0;

function showToast(message) {
  if (!toast || !toastText) return;
  toastText.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

// ---------- Copy email (reuses the address already in the contact section) ----------

const emailLink = document.querySelector('.contact-actions a[href^="mailto:"]');
const emailAddress = emailLink ? decodeURIComponent(emailLink.getAttribute("href").replace(/^mailto:/, "")) : "";

async function copyEmail() {
  if (!emailAddress) return;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(emailAddress);
    } else {
      const field = document.createElement("textarea");
      field.value = emailAddress;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.append(field);
      field.select();
      const copied = document.execCommand("copy");
      field.remove();
      if (!copied) throw new Error("Copy failed");
    }
    showToast("Email copied to clipboard");
  } catch {
    showToast(emailAddress);
  }
}

if (emailAddress) {
  document.querySelectorAll(".copy-email").forEach((button) => {
    button.hidden = false;
    button.addEventListener("click", copyEmail);
  });
}

// ---------- Local time in San Antonio ----------

const localTime = document.querySelector("#local-time");

if (localTime && window.Intl) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    hour: "numeric",
    minute: "2-digit",
  });
  const tick = () => {
    const now = new Date();
    localTime.textContent = formatter.format(now);
    localTime.dateTime = now.toISOString();
  };
  tick();
  localTime.closest(".local-time")?.removeAttribute("hidden");
  setInterval(tick, 30000);
}

// ---------- Command palette (entries come from the page itself) ----------

const palette = document.querySelector("#palette");
const paletteInput = document.querySelector("#palette-input");
const paletteList = document.querySelector("#palette-list");
const paletteEmpty = document.querySelector(".palette-empty");
const paletteTriggers = document.querySelectorAll(".palette-trigger");
const isApple = /Mac|iPhone|iPad/i.test(navigator.userAgentData?.platform || navigator.platform || navigator.userAgent);

document.querySelectorAll(".shortcut-key").forEach((key) => {
  key.textContent = isApple ? "⌘K" : "Ctrl K";
});

const ICONS = {
  section: '<path d="M5 9h14M5 15h14M10 3 8 21M16 3l-2 18" />',
  project: '<path d="m12 3-9 5 9 5 9-5-9-5Z" /><path d="m3 16 9 5 9-5" />',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h10" />',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" />',
  link: '<path d="M7 17 17 7M8 7h9v9" />',
};

const cleanText = (text) => text.replace(/[↗↓→]/g, "").replace(/\s+/g, " ").trim();

function buildCommands() {
  const list = [];

  document.querySelectorAll('.desktop-nav a[href^="#"]').forEach((link) => {
    const section = document.querySelector(link.getAttribute("href"));
    const heading = section?.querySelector("h2");
    list.push({
      group: "Jump to",
      label: cleanText(link.textContent),
      hint: heading ? cleanText(heading.innerText) : "Section",
      icon: "section",
      href: link.getAttribute("href"),
    });
  });

  document.querySelectorAll("#projects article[id]").forEach((article) => {
    const title = article.querySelector(".featured-project-copy h3, .project-card-copy h3");
    const meta = article.querySelector(".project-meta > span");
    if (!title) return;
    list.push({
      group: "Projects",
      label: cleanText(title.textContent),
      hint: meta ? cleanText(meta.textContent) : "Project",
      icon: "project",
      href: `#${article.id}`,
    });
  });

  if (emailAddress) {
    list.push({ group: "Actions", label: "Copy email address", hint: emailAddress, icon: "copy", run: copyEmail });
    list.push({ group: "Actions", label: "Send an email", hint: "Opens your mail app", icon: "mail", href: emailLink.getAttribute("href") });
  }

  document.querySelectorAll('.contact-actions a[href^="https://"]').forEach((link) => {
    const url = new URL(link.href);
    list.push({
      group: "Links",
      label: cleanText(link.textContent),
      hint: `${url.hostname.replace(/^www\./, "")}${url.pathname.replace(/\/$/, "")}`,
      icon: "link",
      href: link.href,
      external: true,
    });
  });

  return list;
}

const commands = buildCommands();
let results = commands;
let activeIndex = 0;

function setActive(index) {
  activeIndex = index;
  paletteList.querySelectorAll('[role="option"]').forEach((option) => {
    const selected = Number(option.dataset.index) === index;
    option.setAttribute("aria-selected", String(selected));
    if (selected) option.scrollIntoView({ block: "nearest" });
  });
  paletteInput.setAttribute("aria-activedescendant", results.length ? `palette-option-${index}` : "");
}

function renderPalette() {
  const terms = paletteInput.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  results = commands.filter((command) => {
    const text = `${command.label} ${command.hint} ${command.group}`.toLowerCase();
    return terms.every((term) => text.includes(term));
  });

  paletteList.replaceChildren();
  let lastGroup = "";

  results.forEach((command, index) => {
    if (command.group !== lastGroup) {
      lastGroup = command.group;
      const heading = document.createElement("li");
      heading.className = "palette-group";
      heading.setAttribute("role", "presentation");
      heading.setAttribute("aria-hidden", "true");
      heading.textContent = command.group;
      paletteList.append(heading);
    }

    const option = document.createElement("li");
    option.className = "palette-option";
    option.id = `palette-option-${index}`;
    option.dataset.index = String(index);
    option.setAttribute("role", "option");
    option.innerHTML = `<span class="opt-icon" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[command.icon]}</svg></span><span class="opt-text"><span class="opt-label"></span><span class="opt-hint"></span></span><span class="opt-enter" aria-hidden="true">↵</span>`;
    option.querySelector(".opt-label").textContent = command.label;
    option.querySelector(".opt-hint").textContent = command.hint;
    option.addEventListener("click", () => runCommand(command));
    option.addEventListener("pointermove", () => {
      if (activeIndex !== index) setActive(index);
    });
    paletteList.append(option);
  });

  paletteEmpty.hidden = results.length > 0;
  setActive(0);
}

function openPalette() {
  if (!palette || palette.open) return;
  closeMenu();
  paletteInput.value = "";
  renderPalette();
  palette.showModal();
  paletteInput.focus();
}

function closePalette() {
  if (palette?.open) palette.close();
}

function runCommand(command) {
  closePalette();

  if (command.run) {
    command.run();
    return;
  }

  if (command.external) {
    window.open(command.href, "_blank", "noopener");
    return;
  }

  if (command.href.startsWith("#")) {
    const target = document.querySelector(command.href);
    if (!target) return;
    // Show hidden content at its final position first, so the jump lands right below the header.
    const pending = [target, ...target.querySelectorAll(".reveal")].filter(
      (item) => item.classList.contains("reveal") && !item.classList.contains("visible")
    );
    pending.forEach((item) => {
      item.style.transition = "none";
      item.classList.add("visible");
    });
    if (pending.length) {
      void target.offsetHeight;
      pending.forEach((item) => {
        item.style.transition = "";
      });
    }
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
    target.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    return;
  }

  window.location.href = command.href;
}

if (palette && paletteInput && paletteList && typeof palette.showModal === "function") {
  paletteTriggers.forEach((trigger) => trigger.addEventListener("click", openPalette));

  paletteInput.addEventListener("input", renderPalette);

  paletteInput.addEventListener("keydown", (event) => {
    if (!results.length) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((activeIndex + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((activeIndex - 1 + results.length) % results.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      runCommand(results[activeIndex]);
    }
  });

  // A click on the dimmed backdrop lands on the dialog itself.
  palette.addEventListener("click", (event) => {
    if (event.target === palette) closePalette();
  });

  document.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (palette.open) {
        closePalette();
      } else {
        openPalette();
      }
    }
  });
} else {
  paletteTriggers.forEach((trigger) => {
    trigger.hidden = true;
  });
}
