// Background: drifting particles drawn in grain, with links to the mouse
"use strict";
{
  // Units are pixels and seconds.
  const LINK = 160;          // distance at which particles join up
  const DRIFT = 36;          // particle speed
  const MOUSE_LINK = 120;    // how close a particle must be to link to the mouse
  const MOUSE_LINE = 0.35;   // how strong those links are (particles use 0.8)

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const N = 64;

  // Blue noise: rank every pixel by always filling the emptiest spot next.
  // Comparing a gradient against it gives even, organic dots instead of TV static.
  function blueNoise() {
    const energy = Float32Array.from({ length: N * N }, () => Math.random() * 0.01);
    const rank = new Uint8Array(N * N), R = 6;
    for (let i = 0; i < N * N; i++) {
      let best = 0;
      for (let k = 1; k < N * N; k++) if (energy[k] < energy[best]) best = k;
      rank[best] = i * 256 / (N * N);
      const x = best % N, y = best / N | 0;
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++)
        energy[(y + dy + N) % N * N + (x + dx + N) % N] += Math.exp(-(dx * dx + dy * dy) / 4.5);
      energy[best] = Infinity;
    }
    return rank;
  }

  const net = document.createElement("canvas"), n = net.getContext("2d");
  const particles = [];
  const mouse = { x: 0, y: 0, on: false };
  let W = 0, H = 0;

  function drift(dt) {
    for (const p of particles) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < 0) { p.x = -p.x; p.vx = Math.abs(p.vx); } else if (p.x > W) { p.x = 2 * W - p.x; p.vx = -Math.abs(p.vx); }
      if (p.y < 0) { p.y = -p.y; p.vy = Math.abs(p.vy); } else if (p.y > H) { p.y = 2 * H - p.y; p.vy = -Math.abs(p.vy); }
    }
  }

  function drawNet() {
    n.fillStyle = "#000"; n.fillRect(0, 0, W, H);
    n.lineWidth = 2;
    const line = (a, b, reach, strength) => {
      const dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
      if (d2 > reach * reach) return;
      n.strokeStyle = `rgba(255,255,255,${(1 - d2 / (reach * reach)) * strength})`;
      n.beginPath(); n.moveTo(a.x, a.y); n.lineTo(b.x, b.y); n.stroke();
    };
    particles.forEach((p, i) => {
      for (let j = i + 1; j < particles.length; j++) line(p, particles[j], LINK, 0.8);
      if (mouse.on) line(p, mouse, MOUSE_LINK, MOUSE_LINE);
    });
    n.fillStyle = "#fff";
    for (const p of particles) { n.beginPath(); n.arc(p.x, p.y, 3.2, 0, 7); n.fill(); }
  }

  const bg = document.getElementById("grain");
  const gl = bg.getContext("webgl", { alpha: false, antialias: false });
  let paint = () => {};
  if (gl) {
    const prog = gl.createProgram();
    const add = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
    };
    add(gl.VERTEX_SHADER, "attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }");
    add(gl.FRAGMENT_SHADER, `
      precision highp float;
      uniform vec2 size; uniform float t, cell;
      uniform sampler2D noise, net;
      void main() {
        vec2 px = floor(gl_FragCoord.xy / cell);
        vec2 uv = (px + .5) * cell / size;
        float line = texture2D(net, uv).r;

        // Slow drifting shade, in several patches
        vec2 p = uv;
        p.x *= mix(1., size.x / size.y, .5);
        float warp = sin(p.y * 2.6 + t * .5) * .55 + sin(p.x * 1.9 - t * .35) * .45;
        float a = sin(p.x * 4.4 + p.y * 3.6 + warp * 1.8 + 2.2 + t * .3);
        float b = sin(p.y * 5.2 - p.x * 3.1 + warp * 1.4 + 1.2 - t * .24);
        float shade = smoothstep(-.6, .5, a * .65 + b * .5);

        float amount = mix(.05, .58, shade) + line * .75;
        float dotOn = step(texture2D(noise, (px + .5) / ${N}.).r + .002, amount);
        vec3 ink = mix(vec3(.67), vec3(.38), line);
        gl_FragColor = vec4(mix(vec3(.965, .965, .96), ink, dotOn), 1.);
      }`);
    gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const texture = (unit, filter, wrap) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    };
    const u = Object.fromEntries(["size", "t", "cell", "noise", "net"].map(k => [k, gl.getUniformLocation(prog, k)]));
    texture(0, gl.NEAREST, gl.REPEAT);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, N, N, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, blueNoise());
    texture(1, gl.LINEAR, gl.CLAMP_TO_EDGE);                  // stays active: updated every frame
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.uniform1i(u.noise, 0); gl.uniform1i(u.net, 1);

    paint = s => {
      const d = devicePixelRatio || 1;
      gl.viewport(0, 0, bg.width, bg.height);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, net);
      gl.uniform2f(u.size, bg.width, bg.height);
      gl.uniform1f(u.t, s);
      gl.uniform1f(u.cell, Math.max(1, Math.round(d)));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }

  // ==================== Mouse and touch ====================
  const place = e => {
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true;
  };
  addEventListener("pointermove", place);
  addEventListener("pointerdown", place);
  const lift = e => { if (e.pointerType !== "mouse") mouse.on = false; };
  addEventListener("pointerup", lift);
  addEventListener("pointercancel", lift);
  document.documentElement.addEventListener("pointerleave", () => { mouse.on = false; });

  // ==================== Size and animate ====================
  function fit() {
    const d = devicePixelRatio || 1, w = bg.clientWidth, h = bg.clientHeight;
    for (const p of particles) { p.x *= w / W; p.y *= h / H; }
    W = net.width = w; H = net.height = h;
    bg.width = Math.round(w * d); bg.height = Math.round(h * d);
    const want = Math.round(Math.min(110, Math.max(28, w * h / 13000)));
    while (particles.length < want) {
      const a = Math.random() * 2 * Math.PI, v = DRIFT * (0.4 + Math.random() * 0.6);
      particles.push({ x: Math.random() * w, y: Math.random() * h, vx: Math.cos(a) * v, vy: Math.sin(a) * v });
    }
    particles.length = want;
    drawNet(); paint(0);
  }
  addEventListener("resize", fit);
  fit();

  if (!still) {
    let last = performance.now();
    requestAnimationFrame(function frame(ms) {
      requestAnimationFrame(frame);
      const dt = Math.min(0.05, Math.max(0, (ms - last) / 1000)); last = ms;
      drift(dt);
      drawNet(); paint(ms / 1000 * 0.35);
    });
  }
}
