// Background particle network (p5.js). Hold the mouse down to pull particles towards it.

const particles = [];

const mouseMaxDistance = 200; // Distance until particles will interact with the mouse
const particleSize = 3;

const lineMaxDistance = 160; // Distance until lines will form between particles
const maxLineOpacity = 70;
const particleOpacity = 110;

let particleColour = [29, 28, 34];

function readParticleColour() {
  const raw = getComputedStyle(document.documentElement).getPropertyValue("--particle");
  const parts = raw.split(",").map(n => parseInt(n, 10));
  if (parts.length === 3 && parts.every(n => !isNaN(n))) particleColour = parts;
}

function particleCount() {
  // Scale with screen area so phones aren't crowded and big monitors aren't empty
  return Math.round(constrain((windowWidth * windowHeight) / 13000, 35, 120));
}

function setup() {
  const cnv = createCanvas(windowWidth, windowHeight);
  cnv.id("bg-canvas");
  cnv.parent(document.body); // p5 otherwise puts it inside <main>, on top of the content
  pixelDensity(Math.min(2, window.devicePixelRatio || 1));

  readParticleColour();
  window.addEventListener("themechange", readParticleColour);
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", readParticleColour);

  for (let i = 0; i < particleCount(); i++) {
    particles.push(new Particle());
  }

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    noLoop();
    redraw();
  }
}

function draw() {
  clear();

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    p.update();

    for (let j = i + 1; j < particles.length; j++) {
      p.drawLine(particles[j]);
    }
    p.drawParticle();
  }
}

function windowResized() {
  // Stretch existing particles to the new size so they don't bunch up at an edge
  const sx = windowWidth / width;
  const sy = windowHeight / height;
  for (const p of particles) {
    p.x *= sx;
    p.y *= sy;
  }

  resizeCanvas(windowWidth, windowHeight);

  const target = particleCount();
  while (particles.length < target) particles.push(new Particle());
  particles.length = target;
}

class Particle {
  constructor(x = random(width), y = random(height)) {
    this.x = x;
    this.y = y;

    this.vx = random(-0.6, 0.6);
    this.vy = random(-0.6, 0.6);
  }

  update() {
    this.mouseInteraction();

    this.x += this.vx;
    this.y += this.vy;

    this.edgeBounce();
  }

  mouseInteraction() {
    if (!mouseIsPressed) return;

    const dx = mouseX - this.x;
    const dy = mouseY - this.y;
    const distSq = dx * dx + dy * dy;
    const maxSq = mouseMaxDistance * mouseMaxDistance;

    if (distSq < maxSq) {
      const mag = Math.sqrt(distSq) || 1;
      this.vx += (dx / mag) * 0.3;
      this.vy += (dy / mag) * 0.3;

      const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
      if (speed > 2.5) {
        this.vx = (this.vx / speed) * 2.5;
        this.vy = (this.vy / speed) * 2.5;
      }
    }
  }

  edgeBounce() {
    if (this.x < 0 || this.x > width) {
      this.vx *= -1;
      this.x = constrain(this.x, 0, width);
    }
    if (this.y < 0 || this.y > height) {
      this.vy *= -1;
      this.y = constrain(this.y, 0, height);
    }
  }

  drawLine(other) {
    const dx = this.x - other.x;
    const dy = this.y - other.y;
    const distSq = dx * dx + dy * dy;
    const maxSq = lineMaxDistance * lineMaxDistance;

    if (distSq < maxSq) {
      const alpha = map(distSq, 0, maxSq, maxLineOpacity, 0);
      stroke(particleColour[0], particleColour[1], particleColour[2], alpha);
      strokeWeight(1);
      line(this.x, this.y, other.x, other.y);
    }
  }

  drawParticle() {
    noStroke();
    fill(particleColour[0], particleColour[1], particleColour[2], particleOpacity);
    circle(this.x, this.y, particleSize);
  }
}
