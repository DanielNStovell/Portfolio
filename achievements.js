// Achievements card: "Show all" button and the competition ranks curve
"use strict";
{
  // ==================== Best five first ====================
  const list = document.querySelector("ol"), all = document.getElementById("all"), allText = all.textContent;
  list.classList.add("short"); all.hidden = false;
  all.setAttribute("aria-expanded", "false");
  all.addEventListener("click", () => {
    const short = list.classList.toggle("short");
    all.textContent = short ? allText : "Show fewer"; all.setAttribute("aria-expanded", String(!short));
  });

  // ==================== Ranks on a normal curve ====================
  // share = rank / number of entrants
  const RESULTS = [
    { name: "Coding Quest 2024", label: "60th of 2083", share: 60 / 2083 },
    { name: "Perse Coding 2025", label: "129th of 5650", share: 129 / 5650 },
    { name: "Codyssi 2025", label: "4th of ~900", share: 4 / 900 },
    // 5th in the national final. ~20,000 is the 2025 entry; swap in the 2026 figure when it's known
    { name: "Bebras 2026", label: "5th of ~20,000", share: 5 / 20000 },
  ];
  const pdf = z => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);

  // z-score with a given share of the distribution above it (integrates the tail inwards)
  function zFromTop(share) {
    const dz = 0.0005;
    let z = 8, area = 0;
    while (area < share) { area += pdf(z - dz / 2) * dz; z -= dz; }
    return z;
  }

  const curve = document.getElementById("curve");
  function drawCurve() {
    const w = curve.clientWidth, h = curve.clientHeight, base = h - 28;
    const [lo, hi] = w < 560 ? [-0.6, 6.1] : [-3.6, 5];       // zoom into the tail on phones
    const X = z => (z - lo) / (hi - lo) * w, Y = z => base - pdf(z) / pdf(0) * (base - 14);
    const path = (a, b) => {
      let d = "";
      for (let z = a; z <= b + 1e-9; z += 0.04) d += `${d ? "L" : "M"}${X(z).toFixed(1)} ${Y(z).toFixed(1)}`;
      return d;
    };
    const from = zFromTop(RESULTS[0].share);              // shade only the tail, from the first result on
    let s = `<path d="${path(from, hi)}L${w} ${base}L${X(from)} ${base}Z" fill="#dcdcda"/>
      <path d="${path(lo, hi)}" fill="none" stroke="#1a1a1a" stroke-width="2"/>
      <line x1="0" x2="${w}" y1="${base}" y2="${base}" stroke="#c9c9c6"/>`;
    for (let z = Math.ceil(lo + 0.2); z <= 4; z++)
      s += `<text x="${X(z)}" y="${base + 20}" text-anchor="middle" fill="#595959">${z === 0 ? "mean" : (z > 0 ? "+" : "−") + Math.abs(z) + "σ"}</text>`;
    RESULTS.forEach((r, i) => {
      const z = zFromTop(r.share), x = X(z), y = i * 43;
      s += `<g><title>${r.name}: ${r.label}, z = ${z.toFixed(2)}</title>
        <line x1="${x}" x2="${x}" y1="${y + 1}" y2="${Y(z)}" stroke="#8a8a87"/>
        <circle cx="${x}" cy="${Y(z)}" r="5" fill="#1a1a1a" stroke="#fff" stroke-width="2"/>
        <text x="${x + 9}" y="${y + 12}" fill="#1a1a1a" font-weight="600">${r.name}</text>
        <text x="${x + 9}" y="${y + 29}" fill="#595959">${r.label}</text></g>`;
    });
    curve.innerHTML = s;
  }
  addEventListener("resize", drawCurve);
  drawCurve();
}
