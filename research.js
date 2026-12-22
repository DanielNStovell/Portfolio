// Research card: three integrators on one orbit, and their energy error
"use strict";
{
  // Test Case 1 from the paper: AU, years and solar masses, same time step and starting conditions.
  const DT = 0.001, YEARS = 10, KEEP = 10;      // KEEP = store every 10th step
  const PLAY_SECONDS = 12;
  const GM = 4 * Math.PI ** 2, M = [1, 1e-3];

  // State is [x, y, vx, vy] for the star, then the planet
  function accel(s) {
    const dx = s[4] - s[0], dy = s[5] - s[1], k = GM / Math.hypot(dx, dy) ** 3;
    return [M[1] * k * dx, M[1] * k * dy, -M[0] * k * dx, -M[0] * k * dy];
  }
  const slope = s => { const a = accel(s); return [s[2], s[3], a[0], a[1], s[6], s[7], a[2], a[3]]; };
  const step = (s, d, h) => s.map((v, i) => v + d[i] * h);
  const energyOf = s => (M[0] * (s[2] ** 2 + s[3] ** 2) + M[1] * (s[6] ** 2 + s[7] ** 2)) / 2
    - GM * M[0] * M[1] / Math.hypot(s[4] - s[0], s[5] - s[1]);

  const METHODS = {
    euler: s => step(s, slope(s), DT),
    verlet: s => {
      const kick = q => { const a = accel(q); return [q[0], q[1], q[2] + a[0] * DT / 2, q[3] + a[1] * DT / 2, q[4], q[5], q[6] + a[2] * DT / 2, q[7] + a[3] * DT / 2]; };
      const h = kick(s);
      return kick([h[0] + h[2] * DT, h[1] + h[3] * DT, h[2], h[3], h[4] + h[6] * DT, h[5] + h[7] * DT, h[6], h[7]]);
    },
    rk4: s => {
      const a = slope(s), b = slope(step(s, a, DT / 2)), c = slope(step(s, b, DT / 2)), d = slope(step(s, c, DT));
      return s.map((v, i) => v + DT / 6 * (a[i] + 2 * b[i] + 2 * c[i] + d[i]));
    },
  };
  const runs = Object.values(METHODS).map(next => {
    let s = [0, 0, 0, 0, 1, 0, 0, 2 * Math.PI], worst = 0;
    const E0 = energyOf(s), path = [[1, 0]], error = [0];
    for (let i = 1; i <= YEARS / DT; i++) {
      s = next(s);
      worst = Math.max(worst, Math.abs(energyOf(s) / E0 - 1));
      if (i % KEEP === 0) { path.push([s[4] - s[0], s[5] - s[1]]); error.push(worst); }   // planet relative to the star
    }
    return { path, error };
  });

  const orbits = [...document.querySelectorAll(".orbits canvas")];
  const energyPlot = document.getElementById("energy"), yearText = document.getElementById("year");
  const LAST = runs[0].path.length - 1;
  let shown = 0, reveal = null, plotWidth = 0;

  function drawOrbits() {
    orbits.forEach((c, m) => {
      const d = devicePixelRatio || 1, size = c.clientWidth, g = c.getContext("2d"), k = size / 3.2;
      if (c.width !== Math.round(size * d)) c.width = c.height = Math.round(size * d);
      g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, size, size); g.translate(size / 2, size / 2);
      g.strokeStyle = "#b4b4b1"; g.lineWidth = 1; g.setLineDash([3, 4]);        // the true orbit
      g.beginPath(); g.arc(0, 0, k, 0, 7); g.stroke(); g.setLineDash([]);
      const p = runs[m].path;
      g.strokeStyle = "#1a1a1a"; g.lineWidth = 1.2; g.beginPath();
      for (let i = 0; i <= shown; i++) g.lineTo(p[i][0] * k, -p[i][1] * k);
      g.stroke(); g.fillStyle = "#1a1a1a";
      g.beginPath(); g.arc(0, 0, 5, 0, 7); g.fill();
      g.beginPath(); g.arc(p[shown][0] * k, -p[shown][1] * k, 4, 0, 7); g.fill();
    });
    yearText.textContent = `Year ${(shown * KEEP * DT).toFixed(1)} of ${YEARS}`;
    if (reveal) reveal.setAttribute("width", plotWidth * shown / LAST + 1);
  }

  function drawEnergy() {
    const w = energyPlot.clientWidth, h = energyPlot.clientHeight, left = 44, right = 112, top = 10, base = h - 28;
    plotWidth = w - left - right;
    const X = i => left + plotWidth * i / LAST;
    const Y = e => top + (base - top) * -Math.log10(Math.max(e, 1e-13)) / 13;
    let s = `<clipPath id="reveal"><rect x="${left}" y="0" width="0" height="${h}"/></clipPath>`;
    for (const [p, label] of [[0, "1"], [4, "10⁻⁴"], [8, "10⁻⁸"], [12, "10⁻¹²"]])
      s += `<line x1="${left}" x2="${w - right}" y1="${Y(10 ** -p)}" y2="${Y(10 ** -p)}" stroke="#e2e2e0"/><text x="${left - 8}" y="${Y(10 ** -p) + 5}" text-anchor="end" fill="#595959">${label}</text>`;
    for (const y of [0, 5, 10])
      s += `<text x="${X(LAST * y / YEARS)}" y="${base + 20}" text-anchor="middle" fill="#595959">${y ? y + " yr" : 0}</text>`;
    ["Euler|3.3 × 10⁻¹", "Velocity Verlet|3.9 × 10⁻⁸", "RK4|1.7 × 10⁻¹¹"].forEach((label, m) => {
      const [name, value] = label.split("|"), y = Y(runs[m].error[LAST]);
      const d = runs[m].error.map((e, i) => i ? `${X(i).toFixed(1)} ${Y(e).toFixed(1)}` : "").slice(1).join("L");
      s += `<path d="M${d}" clip-path="url(#reveal)" fill="none" stroke="#1a1a1a" stroke-width="2"/>
        <text x="${w - right + 10}" y="${y + 2}" fill="#1a1a1a" font-weight="600">${name}</text>
        <text x="${w - right + 10}" y="${y + 19}" fill="#595959">${value}</text>`;
    });
    energyPlot.innerHTML = s;
    reveal = energyPlot.querySelector("#reveal rect");
  }
  function drawStudy() { drawEnergy(); drawOrbits(); }

  let playing = 0;
  function play() {
    const id = ++playing, start = performance.now();
    requestAnimationFrame(function tick(now) {
      if (id !== playing) return;
      shown = Math.min(LAST, Math.max(0, Math.round((now - start) / 1000 / PLAY_SECONDS * LAST)));
      drawOrbits();
      if (shown < LAST) requestAnimationFrame(tick);
    });
  }
  document.getElementById("replay").addEventListener("click", play);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) shown = LAST;
  else new IntersectionObserver((seen, watch) => {
    if (seen.some(e => e.isIntersecting)) { watch.disconnect(); play(); }
  }, { threshold: 0.6 }).observe(document.querySelector(".orbits"));
  addEventListener("resize", drawStudy);
  drawStudy();
}
