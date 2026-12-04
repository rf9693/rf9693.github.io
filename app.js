document.documentElement.classList.add("js");

const header = document.querySelector("[data-header]");
const onScroll = () => {
  if (!header) return;
  header.classList.toggle("is-scrolled", window.scrollY > 12);
};
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

/* Mobile menu */
const burger = document.querySelector("[data-burger]");
const menu = document.getElementById("mobile-menu");
let lastFocused = null;

function setMenu(open) {
  if (!burger || !menu) return;
  burger.setAttribute("aria-expanded", String(open));
  burger.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
  menu.hidden = !open;
  document.body.style.overflow = open ? "hidden" : "";
  if (open) {
    lastFocused = document.activeElement;
    const first = menu.querySelector("a");
    if (first) first.focus();
  } else if (lastFocused) {
    lastFocused.focus();
    lastFocused = null;
  }
}

burger?.addEventListener("click", () => {
  setMenu(burger.getAttribute("aria-expanded") !== "true");
});

menu?.addEventListener("click", (event) => {
  const target = event.target;
  if (target instanceof HTMLAnchorElement) setMenu(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu && !menu.hidden) {
    setMenu(false);
  }
  if (event.key === "Tab" && menu && !menu.hidden) {
    const focusable = menu.querySelectorAll("a, button");
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});

window.addEventListener("resize", () => {
  if (window.innerWidth > 980 && menu && !menu.hidden) setMenu(false);
});

/* Quote builder */
const waNumber = "375293451181";

document.querySelectorAll("[data-quote]").forEach((form) => {
  if (!(form instanceof HTMLFormElement)) return;
  const result = form.querySelector("[data-result]");
  const summary = form.querySelector("[data-summary]");
  const waLink = form.querySelector("[data-wa]");
  const copyButton = form.querySelector("[data-copy]");
  const resetButton = form.querySelector("[data-reset]");
  let message = "";

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const data = new FormData(form);
    const get = (name) => String(data.get(name) ?? "").trim();
    const lines = [
      "Здравствуйте! Заявка с сайта alisveta.by.",
      `Услуга: ${get("service")}`,
      `Объект: ${get("object")}`,
      `Объём: ${get("volume")} шт.`,
      `Срочность: ${get("urgency")}`,
    ];
    if (get("name")) lines.push(`Имя: ${get("name")}`);
    if (get("phone")) lines.push(`Телефон: ${get("phone")}`);
    message = lines.join("\n");

    if (summary) summary.textContent = message;
    if (waLink instanceof HTMLAnchorElement) {
      waLink.href = `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;
    }
    if (result instanceof HTMLElement) {
      result.hidden = false;
      result.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  });

  copyButton?.addEventListener("click", async () => {
    if (!message) return;
    const original = copyButton.textContent;
    try {
      await navigator.clipboard.writeText(message);
      copyButton.textContent = "Скопировано";
    } catch {
      copyButton.textContent = "Не удалось";
    }
    window.setTimeout(() => {
      copyButton.textContent = original;
    }, 1800);
  });

  resetButton?.addEventListener("click", () => {
    if (result instanceof HTMLElement) result.hidden = true;
    message = "";
    const first = form.querySelector("select");
    if (first instanceof HTMLElement) first.focus();
  });
});

/* Service filters */
const filterButtons = Array.from(document.querySelectorAll("[data-filter]"));
if (filterButtons.length) {
  const cards = Array.from(document.querySelectorAll(".service-grid--all .service-card"));
  const count = document.querySelector("[data-count]");

  const apply = (value, updateUrl = true) => {
    filterButtons.forEach((button) => {
      const active = button.getAttribute("data-filter") === value;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    let visible = 0;
    cards.forEach((card) => {
      const show = value === "all" || card.getAttribute("data-group") === value;
      card.hidden = !show;
      if (show) visible += 1;
    });
    if (count) {
      const mod10 = visible % 10;
      const mod100 = visible % 100;
      const word =
        mod10 === 1 && mod100 !== 11
          ? "направление"
          : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)
            ? "направления"
            : "направлений";
      count.textContent = `${visible} ${word}`;
    }
    if (updateUrl && window.history.replaceState) {
      const url = new URL(window.location.href);
      if (value === "all") url.searchParams.delete("group");
      else url.searchParams.set("group", value);
      url.hash = "";
      window.history.replaceState(null, "", url);
    }
  };

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => apply(button.getAttribute("data-filter") || "all"));
  });

  const params = new URLSearchParams(window.location.search);
  const fromUrl = params.get("group");
  const fromHash = window.location.hash.replace("#", "");
  const groupIds = filterButtons.map((button) => button.getAttribute("data-filter"));
  if (fromUrl && groupIds.includes(fromUrl)) apply(fromUrl, false);
  else if (fromHash && groupIds.includes(fromHash)) apply(fromHash, false);
}

/* Reveal on scroll */
const revealItems = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        }
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
  );
  revealItems.forEach((item) => observer.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("is-in"));
}

/* Scroll progress */
const progressBar = document.createElement("div");
progressBar.className = "scroll-progress";
progressBar.setAttribute("aria-hidden", "true");
document.body.appendChild(progressBar);

const updateProgress = () => {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const value = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
  progressBar.style.transform = `scaleX(${value.toFixed(4)})`;
};
updateProgress();
window.addEventListener("scroll", updateProgress, { passive: true });
window.addEventListener("resize", updateProgress, { passive: true });

/* Pointer-driven polish */
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const calmMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (finePointer && !calmMotion) {
  document.querySelectorAll(".service-card, .case-card").forEach((card) => {
    const glow = document.createElement("span");
    glow.className = "card-glow";
    glow.setAttribute("aria-hidden", "true");
    card.prepend(glow);

    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      glow.style.setProperty("--gx", `${(event.clientX - rect.left).toFixed(0)}px`);
      glow.style.setProperty("--gy", `${(event.clientY - rect.top).toFixed(0)}px`);
    });
  });

  document.querySelectorAll(".hero__actions .btn").forEach((button) => {
    button.addEventListener("pointermove", (event) => {
      const rect = button.getBoundingClientRect();
      const x = (event.clientX - (rect.left + rect.width / 2)) * 0.1;
      const y = (event.clientY - (rect.top + rect.height / 2)) * 0.16;
      button.style.translate = `${x.toFixed(2)}px ${y.toFixed(2)}px`;
    });

    button.addEventListener("pointerleave", () => {
      button.style.translate = "0 0";
    });
  });
}

/* Protocol deck */
const deck = document.querySelector("[data-protocol]");
if (deck) {
  const tabs = Array.from(deck.querySelectorAll("[data-proto-tab]"));
  const panels = Array.from(deck.querySelectorAll(".protocol__slide"));
  const counter = deck.querySelector("[data-proto-counter]");
  const progress = deck.querySelector("[data-proto-progress]");
  const prev = deck.querySelector("[data-proto-prev]");
  const next = deck.querySelector("[data-proto-next]");
  const sheet = deck.querySelector(".protocol__sheet");
  let index = 0;

  const render = (target, focusTab = false) => {
    index = Math.max(0, Math.min(tabs.length - 1, target));

    tabs.forEach((tab, i) => {
      const active = i === index;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      if (active && focusTab) tab.focus();
    });

    panels.forEach((panel, i) => {
      const active = i === index;
      panel.classList.toggle("is-active", active);
      panel.hidden = !active;
    });

    if (counter) {
      counter.textContent = `${String(index + 1).padStart(2, "0")} / ${String(tabs.length).padStart(2, "0")}`;
    }
    if (progress) progress.style.width = `${((index + 1) / tabs.length) * 100}%`;
    if (prev) prev.disabled = index === 0;
    if (next) next.disabled = index === tabs.length - 1;
    if (sheet) sheet.scrollTop = 0;

    // На телефоне лист прокручивается вместе со страницей: если новый документ
    // открыт посреди длинного, возвращаем читателя к его началу
    if (sheet && window.matchMedia("(max-width: 700px)").matches) {
      const bar = deck.querySelector(".protocol__bar");
      if (bar && bar.getBoundingClientRect().top < 0) {
        bar.scrollIntoView({ block: "start" });
      }
    }
  };

  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => render(i));
    tab.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown" || event.key === "ArrowRight") {
        event.preventDefault();
        render(i + 1, true);
      } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
        event.preventDefault();
        render(i - 1, true);
      } else if (event.key === "Home") {
        event.preventDefault();
        render(0, true);
      } else if (event.key === "End") {
        event.preventDefault();
        render(tabs.length - 1, true);
      }
    });
  });

  prev?.addEventListener("click", () => render(index - 1));
  next?.addEventListener("click", () => render(index + 1));

  // Переключение документов жестом — палец, мышь или перо.
  // Горизонтальный жест листает, вертикальный остаётся прокруткой
  // (на тач-экране touch-action: pan-y).
  const stage = deck.querySelector(".protocol__stage") || sheet;
  if (stage) {
    let startX = 0;
    let startY = 0;
    let axis = null;
    let dragging = null;

    stage.addEventListener("pointerdown", (event) => {
      if (!event.isPrimary || event.button > 0) return;
      startX = event.clientX;
      startY = event.clientY;
      axis = null;
      dragging = event.pointerId;
    });

    stage.addEventListener("pointermove", (event) => {
      if (dragging !== event.pointerId || axis) return;
      const dx = Math.abs(event.clientX - startX);
      const dy = Math.abs(event.clientY - startY);
      if (dx < 10 && dy < 10) return;
      axis = dx > dy ? "x" : "y";
      if (axis === "x" && event.pointerType === "mouse") {
        document.body.style.userSelect = "none";
      }
    });

    const finish = (event) => {
      if (dragging !== event.pointerId) return;
      const alongX = axis === "x";
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      dragging = null;
      axis = null;
      document.body.style.userSelect = "";
      if (!alongX) return;
      if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      const target = dx < 0 ? index + 1 : index - 1;
      if (target >= 0 && target < tabs.length) render(target);
    };

    stage.addEventListener("pointerup", finish);
    stage.addEventListener("pointercancel", (event) => {
      if (dragging !== event.pointerId) return;
      dragging = null;
      axis = null;
      document.body.style.userSelect = "";
    });
  }

  render(0);
}
