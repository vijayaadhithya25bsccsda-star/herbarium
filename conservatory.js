(() => {
  const canvas = document.getElementById("conservatory");
  const ctx = canvas.getContext("2d", { alpha: false });

  // UI Controls
  const btnAtmosphere = document.getElementById("btn-atmosphere");
  const btnBreeze = document.getElementById("btn-breeze");
  const btnGlow = document.getElementById("btn-glow");

  const state = {
    width: 0,
    height: 0,
    dpr: Math.min(window.devicePixelRatio || 1, 2),
    time: 0,
    mode: "moonlit", // "moonlit" | "dawn"
    breeze: true,
    glowLevel: 1.0, // 1.0 = High, 0.45 = Soft
    mouse: { x: -9999, y: -9999, vx: 0, vy: 0, active: false },
  };

  // Color palettes
  const PALETTES = {
    moonlit: {
      skyTop: "#030911",
      skyMid: "#081b26",
      skyBot: "#0e2e36",
      moonColor: "rgba(195, 240, 255, 0.9)",
      moonGlow: "rgba(110, 220, 245, 0.22)",
      rayColor: [110, 235, 225],
      glassTint: "rgba(130, 220, 235, 0.055)",
      glassHighlight: "rgba(210, 250, 255, 0.16)",
      iron: "#142229",
      ironHighlight: "#2b4550",
      groundTop: "#0b1f22",
      groundBot: "#040c0e",
    },
    dawn: {
      skyTop: "#130c24",
      skyMid: "#2c1d3d",
      skyBot: "#5c3b52",
      moonColor: "rgba(255, 220, 170, 0.92)",
      moonGlow: "rgba(255, 175, 110, 0.25)",
      rayColor: [255, 205, 145],
      glassTint: "rgba(255, 205, 170, 0.05)",
      glassHighlight: "rgba(255, 235, 210, 0.18)",
      iron: "#1c1824",
      ironHighlight: "#40344c",
      groundTop: "#131e20",
      groundBot: "#060b0c",
    },
  };

  // Scene entities
  let stars = [];
  let bgTrees = [];
  let ferns = [];
  let flowers = [];
  let vines = [];
  let mushrooms = [];
  let spores = [];
  let burstSpores = [];
  let lightRays = [];

  const rand = (min, max) => min + Math.random() * (max - min);
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  function resize() {
    state.width = window.innerWidth;
    state.height = window.innerHeight;
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(state.width * state.dpr);
    canvas.height = Math.floor(state.height * state.dpr);
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    buildScene();
  }

  function buildScene() {
    const { width: w, height: h } = state;
    const floorY = h * 0.84;

    // 1. Stars outside the glass
    stars = Array.from({ length: 90 }, () => ({
      x: rand(0, w),
      y: rand(0, h * 0.65),
      r: rand(0.6, 1.8),
      phase: rand(0, Math.PI * 2),
      speed: rand(0.6, 2.0),
    }));

    // 2. Distant silhouettes outside conservatory
    bgTrees = Array.from({ length: 18 }, (_, i) => ({
      x: (i / 17) * w + rand(-30, 30),
      w: rand(40, 110),
      h: rand(h * 0.18, h * 0.42),
    }));

    // 3. Volumetric light rays
    lightRays = Array.from({ length: 6 }, (_, i) => ({
      x: w * (0.14 + i * 0.14) + rand(-25, 25),
      width: rand(65, 140),
      angle: rand(0.14, 0.28),
      phase: rand(0, Math.PI * 2),
      speed: rand(0.25, 0.55),
    }));

    // 4. Hanging vines from the glass arches
    vines = Array.from({ length: Math.max(8, Math.floor(w / 130)) }, () => ({
      x: rand(w * 0.06, w * 0.94),
      y: rand(h * 0.06, h * 0.18),
      length: rand(h * 0.16, h * 0.34),
      leaves: Math.floor(rand(6, 12)),
      phase: rand(0, Math.PI * 2),
      hue: rand(145, 185),
    }));

    // 5. Animated ferns & leafy plants along the conservatory floor
    ferns = [];
    const fernCount = Math.max(12, Math.floor(w / 75));
    for (let i = 0; i < fernCount; i++) {
      const baseX = (i / (fernCount - 1)) * w * 0.92 + w * 0.04 + rand(-25, 25);
      const fronds = Math.floor(rand(3, 6));
      for (let f = 0; f < fronds; f++) {
        ferns.push({
          x: baseX + rand(-12, 12),
          y: floorY + rand(-6, 18),
          height: rand(h * 0.12, h * 0.28),
          lean: rand(-0.65, 0.65),
          leafCount: Math.floor(rand(8, 15)),
          hue: rand(145, 195),
          phase: rand(0, Math.PI * 2),
          glowing: Math.random() < 0.45,
        });
      }
    }

    // 6. Magical glowing flowers
    const flowerPalettes = [
      { petal: "#7affea", core: "#ffffff", glow: "rgba(90, 255, 225, 0.45)" },
      { petal: "#c49bff", core: "#ffe6ff", glow: "rgba(185, 130, 255, 0.45)" },
      { petal: "#78c8ff", core: "#e8fbff", glow: "rgba(100, 200, 255, 0.45)" },
      { petal: "#ff9ed8", core: "#fff0f8", glow: "rgba(255, 140, 210, 0.42)" },
      { petal: "#ffe28a", core: "#ffffff", glow: "rgba(255, 215, 110, 0.42)" },
    ];
    const flowerCount = Math.max(9, Math.floor(w / 115));
    flowers = Array.from({ length: flowerCount }, (_, i) => {
      const pal = flowerPalettes[i % flowerPalettes.length];
      return {
        x: (i / (flowerCount - 1)) * w * 0.84 + w * 0.08 + rand(-30, 30),
        y: floorY + rand(-4, 16),
        stemH: rand(h * 0.13, h * 0.29),
        curve: rand(-45, 45),
        petals: Math.floor(rand(5, 8)),
        radius: rand(13, 24),
        phase: rand(0, Math.PI * 2),
        palette: pal,
      };
    });

    // 7. Bioluminescent mushrooms
    mushrooms = Array.from({ length: Math.max(10, Math.floor(w / 95)) }, () => ({
      x: rand(w * 0.05, w * 0.95),
      y: floorY + rand(4, 24),
      h: rand(12, 28),
      capW: rand(12, 24),
      hue: rand(165, 215),
      phase: rand(0, Math.PI * 2),
    }));

    // 8. Floating spores
    const sporeCount = Math.min(180, Math.max(80, Math.floor((w * h) / 9500)));
    spores = Array.from({ length: sporeCount }, () => createSpore(w, h, false));
  }

  function createSpore(w, h, fromBottom = true) {
    const colors = [
      [120, 255, 225],
      [165, 235, 255],
      [210, 165, 255],
      [255, 225, 145],
    ];
    const col = colors[Math.floor(Math.random() * colors.length)];
    return {
      x: rand(0, w),
      y: fromBottom ? rand(h * 0.85, h) : rand(0, h),
      vx: rand(-8, 8),
      vy: rand(-26, -10),
      r: rand(1.2, 3.4),
      col,
      alpha: rand(0.35, 0.95),
      phase: rand(0, Math.PI * 2),
      twinkleSpeed: rand(1.5, 4.0),
    };
  }

  function spawnBurst(x, y, count = 22) {
    const colors = [
      [120, 255, 230],
      [205, 155, 255],
      [255, 220, 130],
    ];
    for (let i = 0; i < count; i++) {
      const angle = rand(0, Math.PI * 2);
      const speed = rand(20, 95);
      burstSpores.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 18,
        r: rand(1.6, 3.8),
        col: colors[i % colors.length],
        life: 1.0,
        decay: rand(0.35, 0.75),
      });
    }
  }

  // --- Drawing Helpers ---

  function drawSkyAndOutside(pal, t) {
    const { width: w, height: h } = state;
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, pal.skyTop);
    grad.addColorStop(0.55, pal.skyMid);
    grad.addColorStop(1, pal.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Stars
    for (const s of stars) {
      const twinkle = 0.45 + 0.55 * Math.sin(t * s.speed + s.phase);
      ctx.fillStyle = `rgba(225, 245, 255, ${twinkle * 0.7})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Moon / Dawn Orb
    const moonX = w * 0.76;
    const moonY = h * 0.2;
    const moonGlow = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 170);
    moonGlow.addColorStop(0, pal.moonGlow);
    moonGlow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = moonGlow;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 170, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pal.moonColor;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 28, 0, Math.PI * 2);
    ctx.fill();

    // Distant misty foliage outside glass
    ctx.fillStyle = "rgba(5, 14, 20, 0.65)";
    const baseLine = h * 0.85;
    for (const tree of bgTrees) {
      ctx.beginPath();
      ctx.ellipse(tree.x, baseLine - tree.h * 0.35, tree.w * 0.55, tree.h * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawGlassConservatoryBack(pal) {
    const { width: w, height: h } = state;
    const archTop = h * 0.05;
    const eaveY = h * 0.28;
    const floorY = h * 0.86;

    // Translucent glass pane fill
    ctx.fillStyle = pal.glassTint;
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.lineTo(0, eaveY);
    ctx.quadraticCurveTo(w * 0.5, archTop - h * 0.04, w, eaveY);
    ctx.lineTo(w, floorY);
    ctx.closePath();
    ctx.fill();

    // Subtle vertical mullions & arched ribs
    ctx.strokeStyle = pal.iron;
    ctx.lineWidth = 3;
    const cols = Math.max(6, Math.floor(w / 180));
    for (let i = 0; i <= cols; i++) {
      const x = (i / cols) * w;
      const tNorm = i / cols;
      // Approximate arch height at x
      const archY = eaveY - Math.sin(tNorm * Math.PI) * (eaveY - archTop);
      ctx.beginPath();
      ctx.moveTo(x, floorY);
      ctx.lineTo(x, archY);
      ctx.stroke();

      // Specular glass highlight next to mullion
      ctx.strokeStyle = pal.glassHighlight;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x + 4, floorY - 20);
      ctx.lineTo(x + 4, archY + 12);
      ctx.stroke();

      ctx.strokeStyle = pal.iron;
      ctx.lineWidth = 3;
    }

    // Horizontal transoms
    const rows = [eaveY, h * 0.52, h * 0.7];
    for (const ry of rows) {
      ctx.strokeStyle = pal.iron;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, ry);
      ctx.lineTo(w, ry);
      ctx.stroke();
    }

    // Main roof arch
    ctx.strokeStyle = pal.ironHighlight;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, eaveY);
    ctx.quadraticCurveTo(w * 0.5, archTop - h * 0.04, w, eaveY);
    ctx.stroke();
  }

  function drawAtmosphericRays(pal, t) {
    const { height: h } = state;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const [r, g, b] = pal.rayColor;

    for (const ray of lightRays) {
      const pulse = 0.55 + 0.45 * Math.sin(t * ray.speed + ray.phase);
      const alpha = 0.055 * pulse * state.glowLevel;
      const xTop = ray.x;
      const xBot = ray.x - Math.tan(ray.angle) * h;

      const grad = ctx.createLinearGradient(xTop, 0, xBot, h * 0.9);
      grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${alpha * 1.4})`);
      grad.addColorStop(0.6, `rgba(${r}, ${g}, ${b}, ${alpha * 0.5})`);
      grad.addColorStop(1, "rgba(0,0,0,0)");

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(xTop - ray.width * 0.35, 0);
      ctx.lineTo(xTop + ray.width * 0.35, 0);
      ctx.lineTo(xBot + ray.width * 1.1, h * 0.92);
      ctx.lineTo(xBot - ray.width * 1.1, h * 0.92);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawGround(pal) {
    const { width: w, height: h } = state;
    const floorY = h * 0.84;
    const grad = ctx.createLinearGradient(0, floorY, 0, h);
    grad.addColorStop(0, pal.groundTop);
    grad.addColorStop(1, pal.groundBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, floorY, w, h - floorY);

    // Soft mossy rim
    ctx.strokeStyle = "rgba(95, 220, 185, 0.14)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.lineTo(w, floorY);
    ctx.stroke();
  }

  function drawVines(t) {
    const breezeAmp = state.breeze ? 1 : 0.15;
    for (const v of vines) {
      const sway = Math.sin(t * 1.1 + v.phase) * 14 * breezeAmp;
      const endX = v.x + sway;
      const endY = v.y + v.length;

      ctx.strokeStyle = `hsla(${v.hue}, 55%, 32%, 0.85)`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(v.x, v.y);
      ctx.quadraticCurveTo(v.x + sway * 0.4, v.y + v.length * 0.5, endX, endY);
      ctx.stroke();

      for (let i = 1; i <= v.leaves; i++) {
        const p = i / v.leaves;
        const lx = v.x + sway * p * p;
        const ly = v.y + v.length * p;
        const side = i % 2 === 0 ? 1 : -1;
        const leafSway = Math.sin(t * 2 + v.phase + i) * 0.18 * breezeAmp;

        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(side * 0.65 + leafSway);
        ctx.fillStyle = `hsla(${v.hue}, 75%, ${i === v.leaves ? 68 : 44}%, 0.88)`;
        ctx.beginPath();
        ctx.ellipse(side * 6, 0, 7, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  function drawFerns(t) {
    const breezeAmp = state.breeze ? 1 : 0.15;
    for (const f of ferns) {
      const sway = Math.sin(t * 1.35 + f.phase) * 16 * breezeAmp;
      const tipX = f.x + f.lean * f.height * 0.55 + sway;
      const tipY = f.y - f.height;
      const ctrlX = f.x + f.lean * f.height * 0.2 + sway * 0.35;
      const ctrlY = f.y - f.height * 0.55;

      ctx.strokeStyle = `hsla(${f.hue}, 65%, 36%, 0.9)`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(f.x, f.y);
      ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
      ctx.stroke();

      // Leaflets along the frond
      for (let i = 2; i <= f.leafCount; i++) {
        const p = i / f.leafCount;
        const inv = 1 - p;
        const px = inv * inv * f.x + 2 * inv * p * ctrlX + p * p * tipX;
        const py = inv * inv * f.y + 2 * inv * p * ctrlY + p * p * tipY;
        const size = (1 - p * 0.65) * 12;

        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(side * 0.75 + sway * 0.01);
          const lum = f.glowing ? 56 : 38;
          ctx.fillStyle = `hsla(${f.hue}, 78%, ${lum}%, 0.85)`;
          ctx.beginPath();
          ctx.ellipse(side * size * 0.55, 0, size * 0.65, size * 0.24, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }
  }

  function drawMushrooms(t) {
    for (const m of mushrooms) {
      const pulse = 0.7 + 0.3 * Math.sin(t * 1.8 + m.phase);

      // Stem
      ctx.strokeStyle = `hsla(${m.hue}, 40%, 70%, 0.75)`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(m.x, m.y - m.h);
      ctx.stroke();

      // Glow aura
      if (state.glowLevel > 0.2) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const g = ctx.createRadialGradient(m.x, m.y - m.h, 2, m.x, m.y - m.h, m.capW * 1.8);
        g.addColorStop(0, `hsla(${m.hue}, 95%, 65%, ${0.38 * pulse * state.glowLevel})`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(m.x, m.y - m.h, m.capW * 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Cap
      ctx.fillStyle = `hsla(${m.hue}, 90%, 66%, 0.92)`;
      ctx.beginPath();
      ctx.ellipse(m.x, m.y - m.h, m.capW * 0.55, m.capW * 0.32, 0, Math.PI, 0);
      ctx.fill();
    }
  }

  function drawFlowers(t) {
    const breezeAmp = state.breeze ? 1 : 0.15;
    for (const fl of flowers) {
      const sway = Math.sin(t * 1.25 + fl.phase) * 14 * breezeAmp;
      const headX = fl.x + fl.curve * 0.45 + sway;
      const headY = fl.y - fl.stemH;

      // Stem
      ctx.strokeStyle = "rgba(85, 195, 155, 0.85)";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(fl.x, fl.y);
      ctx.quadraticCurveTo(fl.x + fl.curve * 0.2, fl.y - fl.stemH * 0.5, headX, headY);
      ctx.stroke();

      // Bioluminescent bloom
      const pulse = 0.78 + 0.22 * Math.sin(t * 2.1 + fl.phase);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const glowR = fl.radius * 3.2;
      const grad = ctx.createRadialGradient(headX, headY, 2, headX, headY, glowR);
      grad.addColorStop(0, fl.palette.glow);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = pulse * state.glowLevel;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(headX, headY, glowR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Petals
      ctx.save();
      ctx.translate(headX, headY);
      ctx.rotate(sway * 0.012);
      for (let p = 0; p < fl.petals; p++) {
        const angle = (p / fl.petals) * Math.PI * 2;
        ctx.save();
        ctx.rotate(angle);
        ctx.fillStyle = fl.palette.petal;
        ctx.globalAlpha = 0.88;
        ctx.beginPath();
        ctx.ellipse(fl.radius * 0.55, 0, fl.radius * 0.55, fl.radius * 0.26, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Luminous core
      ctx.fillStyle = fl.palette.core;
      ctx.beginPath();
      ctx.arc(0, 0, fl.radius * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function updateAndDrawSpores(dt, t) {
    const { width: w, height: h, mouse } = state;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    for (let i = 0; i < spores.length; i++) {
      const s = spores[i];
      const drift = Math.sin(t * 0.9 + s.phase) * 14;
      s.x += (s.vx + drift) * dt;
      s.y += s.vy * dt;

      // Gentle cursor interaction
      if (mouse.active) {
        const dx = s.x - mouse.x;
        const dy = s.y - mouse.y;
        const distSq = dx * dx + dy * dy;
        if (distSq < 16000 && distSq > 1) {
          const dist = Math.sqrt(distSq);
          const force = (1 - dist / 126) * 65;
          s.x += (dx / dist) * force * dt;
          s.y += (dy / dist) * force * dt;
        }
      }

      if (s.y < -20 || s.x < -30 || s.x > w + 30) {
        spores[i] = createSpore(w, h, true);
        continue;
      }

      const twinkle = 0.5 + 0.5 * Math.sin(t * s.twinkleSpeed + s.phase);
      const alpha = s.alpha * twinkle * (0.65 + 0.35 * state.glowLevel);
      const [r, g, b] = s.col;

      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha * 0.35})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * 2.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Interactive burst spores
    for (let i = burstSpores.length - 1; i >= 0; i--) {
      const bs = burstSpores[i];
      bs.x += bs.vx * dt;
      bs.y += bs.vy * dt;
      bs.vx *= 0.985;
      bs.vy *= 0.985;
      bs.life -= bs.decay * dt;

      if (bs.life <= 0) {
        burstSpores.splice(i, 1);
        continue;
      }

      const [r, g, b] = bs.col;
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${bs.life * 0.9})`;
      ctx.beginPath();
      ctx.arc(bs.x, bs.y, bs.r * bs.life, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawForegroundGlassSheen(pal) {
    const { width: w, height: h } = state;
    // Subtle diagonal glass reflection across the whole conservatory
    const sheen = ctx.createLinearGradient(0, 0, w, h);
    sheen.addColorStop(0, "rgba(255, 255, 255, 0.03)");
    sheen.addColorStop(0.35, "rgba(255, 255, 255, 0)");
    sheen.addColorStop(0.65, pal.glassHighlight);
    sheen.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);
  }

  // --- Main Loop ---
  let lastTime = performance.now();

  function frame(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    state.time += dt;

    const pal = PALETTES[state.mode];
    const t = state.time;

    drawSkyAndOutside(pal, t);
    drawGlassConservatoryBack(pal);
    drawAtmosphericRays(pal, t);
    drawGround(pal);
    drawVines(t);
    drawFerns(t);
    drawMushrooms(t);
    drawFlowers(t);
    updateAndDrawSpores(dt, t);
    drawForegroundGlassSheen(pal);

    requestAnimationFrame(frame);
  }

  // --- Events ---
  window.addEventListener("resize", resize);

  canvas.addEventListener("pointermove", (e) => {
    state.mouse.x = e.clientX;
    state.mouse.y = e.clientY;
    state.mouse.active = true;
  });

  canvas.addEventListener("pointerleave", () => {
    state.mouse.active = false;
  });

  canvas.addEventListener("pointerdown", (e) => {
    spawnBurst(e.clientX, e.clientY, 24);
  });

  btnAtmosphere.addEventListener("click", () => {
    state.mode = state.mode === "moonlit" ? "dawn" : "moonlit";
    btnAtmosphere.classList.toggle("dawn", state.mode === "dawn");
    btnAtmosphere.innerHTML = `<span class="dot"></span> ${state.mode === "moonlit" ? "Moonlit" : "Dawn"}`;
  });

  btnBreeze.addEventListener("click", () => {
    state.breeze = !state.breeze;
    btnBreeze.textContent = `Breeze: ${state.breeze ? "On" : "Off"}`;
  });

  btnGlow.addEventListener("click", () => {
    state.glowLevel = state.glowLevel > 0.7 ? 0.45 : 1.0;
    btnGlow.textContent = `Glow: ${state.glowLevel > 0.7 ? "High" : "Soft"}`;
  });

  // Initialize
  resize();
  requestAnimationFrame(frame);
})();
