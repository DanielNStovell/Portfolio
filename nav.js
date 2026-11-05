document.addEventListener("DOMContentLoaded", () => {
  setupTabs();
  setupThemeToggle();
  renderInlineMaths();
});

function setupTabs() {
  const tabs = document.querySelectorAll(".nav-item");
  const underline = document.querySelector(".nav-underline");
  const panels = document.querySelectorAll(".tab-panel");
  if (!tabs.length || !underline) return;

  function moveUnderline(el) {
    underline.style.width = el.offsetWidth + "px";
    underline.style.transform = `translateX(${el.offsetLeft}px)`;
  }

  function activateTab(tab, updateHash) {
    const targetId = tab.dataset.tab;

    tabs.forEach(t => {
      t.classList.remove("active");
      t.setAttribute("aria-selected", "false");
    });
    panels.forEach(p => p.classList.remove("active"));

    tab.classList.add("active");
    tab.setAttribute("aria-selected", "true");
    document.getElementById(targetId).classList.add("active");

    moveUnderline(tab);

    if (updateHash) history.replaceState(null, "", "#" + targetId);
  }

  tabs.forEach(tab => {
    tab.addEventListener("click", () => activateTab(tab, true));
  });

  // Open the tab named in the URL (e.g. /#achievements), otherwise the default
  const fromHash = document.querySelector(`.nav-item[data-tab="${location.hash.slice(1)}"]`);
  activateTab(fromHash || document.querySelector(".nav-item.active") || tabs[0], false);

  // Web fonts change the button widths once they load
  const refresh = () => moveUnderline(document.querySelector(".nav-item.active"));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
  window.addEventListener("resize", refresh);
}

function currentTheme() {
  const set = document.documentElement.dataset.theme;
  if (set) return set;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function setupThemeToggle() {
  const toggle = document.querySelector(".theme-toggle");
  if (!toggle) return;

  toggle.addEventListener("click", () => {
    const next = currentTheme() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (e) {}
    window.dispatchEvent(new Event("themechange"));
  });
}

function renderInlineMaths() {
  if (typeof katex === "undefined") return;
  document.querySelectorAll("[data-tex]").forEach(el => {
    try {
      katex.render(el.dataset.tex, el, { displayMode: true, throwOnError: false });
    } catch (e) {}
  });
}
