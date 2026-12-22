// Achievements card: best results first, with a "Show all" button
"use strict";
{
  const list = document.querySelector("ol"), all = document.getElementById("all"), allText = all.textContent;
  list.classList.add("short"); all.hidden = false;
  all.setAttribute("aria-expanded", "false");
  all.addEventListener("click", () => {
    const short = list.classList.toggle("short");
    all.textContent = short ? allText : "Show fewer"; all.setAttribute("aria-expanded", String(!short));
  });
}
