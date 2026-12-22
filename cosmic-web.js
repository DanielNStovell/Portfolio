// Cosmic web card: click a stage to see it bigger
"use strict";
{
  const bigWeb = document.getElementById("web"), stages = [...document.querySelectorAll(".stages button")];
  stages.forEach(b => b.addEventListener("click", () => {
    bigWeb.src = b.querySelector("img").src;
    bigWeb.alt = `Cosmic web simulation at growth factor ${b.textContent.trim().slice(4)}`;
    stages.forEach(s => s.setAttribute("aria-pressed", String(s === b)));
  }));
}
