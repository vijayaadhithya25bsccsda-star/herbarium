(() => {
  const canvas = document.getElementById("planisphere");
  const ctx = canvas.getContext("2d");

  const alignmentFill = document.getElementById("alignment-fill");
  const alignmentPct = document.getElementById("alignment-pct");
  const moveCountEl = document.getElementById("move-count");
  const solvedBanner = document.getElementById("solved-banner");
  const btnScramble = document.getElementById("btn-scramble");
  const btnSolve = document.getElementById("btn-solve");

  const SECTORS = 12;
  const SECTOR_ANGLE = (Math.PI * 2) / SECTORS;

  const state = {
    w: 0,
    h: 0,
    cx: 0,
    cy: 0,
    maxR: 0,
    dpr: Math.min(window.devicePixelRatio || 1, 2),
    activeRing: -1,
    hoverRing: -1,
    dragStartAngle: 0,
    startAngles: [0, 0, 0],
    moves: 0,
    solved: false,
    time: 0,
    rewardParticles: [],
  };

  // Three concentric rotatable rings with coupled celestial mechanics
  // coupling: [delta_ring0, delta_ring1, delta_ring2] per 1x rotation of this ring
  const rings = [
    {
      name: "Pressed Flora",
      innerRatio: 0.72,
      outerRatio: 0.96,
      angle: 0,
      target: 0,
      coupling: [1, -1, 0], // Outer spins Middle in opposite direction
      fill: "rgba(18, 42, 46, 0.72)",
      stroke: "rgba(190, 235, 215, 0.35)",
      type: "flora",
    },
    {
      name: "Constellations",
      innerRatio: 0.46,
      outerRatio: 0.70,
      angle: 0,
      target: 0,
      coupling: [0, 1, 1], // Middle spins Inner in same direction
      fill: "rgba(12, 28, 38, 0.78)",
      stroke: "rgba(145, 210, 255, 0.35)",
      type: "constellation",
    },
    {
      name: "Celestial Petals",
      innerRatio: 0.22,
      outerRatio: 0.44,
      angle: 0,
      target: 0,
      coupling: [1, 0, 1], // Inner spins Outer in same direction
      fill: "rgba(22, 34, 42, 0.85)",
      stroke: "rgba(255, 220, 145, 0.4)",
      type: "sigil",
    },
  ];

  function normAngle(a) {
    let res = a % (Math.PI * 2);
    if (res > Math.PI) res -= Math.PI * 2;
    if (res < -Math.PI) res += Math.PI * 2;
    return res;
  }

  function resize() {
    state.w = window.innerWidth;
    state.h = window.innerHeight;
    state.cx = state.w * 0.5;
    state.cy = state.h * 0.52;
    state.maxR = Math.min(state.w, state.h) * 0.42;
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(state.w * state.dpr);
    canvas.height = Math.floor(state.h * state.dpr);
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  }

  // Scramble using valid coupled moves so the puzzle is guaranteed solvable
  function scrambleRings() {
    for (const r of rings) r.angle = 0;
    for (let m = 0; m < 8; m++) {
      const rIdx = Math.floor(Math.random() * rings.length);
      const dir = Math.random() < 0.5 ? 1 : -1;
      const steps = (Math.floor(Math.random() * 3) + 1) * dir;
      const delta = steps * SECTOR_ANGLE;
      const coup = rings[rIdx].coupling;
      for (let i = 0; i < rings.length; i++) {
        rings[i].angle += delta * coup[i];
      }
    }
    state.moves = 0;
    state.rewardParticles = [];
    updateAlignment();
  }

  function spawnRewardBurst() {
    const colors = ["#ffe394", "#8ff5d4", "#9bd8ff", "#ff9ed8"];
    for (let i = 0; i < 64; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 140;
      state.rewardParticles.push({
        x: state.cx,
        y: state.cy,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        r: 2 + Math.random() * 3,
        col: colors[i % colors.length],
        life: 1.0,
      });
    }
  }

  function updateAlignment() {
    let totalScore = 0;
    for (const r of rings) {
      const diff = Math.abs(normAngle(r.angle - r.target));
      const score = Math.max(0, 1 - diff / Math.PI);
      totalScore += score;
    }
    const pct = Math.round((totalScore / rings.length) * 100);
    alignmentFill.style.width = `${pct}%`;
    alignmentPct.textContent = `${pct}%`;
    moveCountEl.textContent = `Moves: ${state.moves}`;

    const isSolved = rings.every((r) => Math.abs(normAngle(r.angle - r.target)) < 0.08);
    if (isSolved && !state.solved) {
      spawnRewardBurst();
    }
    state.solved = isSolved;
    solvedBanner.classList.toggle("hidden", !isSolved);
  }

  // --- Botanical & Constellation Drawing ---

  function drawPressedFloraSymbol(x, y, idx, isAligned) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = isAligned ? "#ffe394" : "#8ff5d4";
    ctx.fillStyle = isAligned ? "rgba(255, 227, 148, 0.28)" : "rgba(143, 245, 212, 0.18)";
    ctx.lineWidth = 1.4;

    const kind = idx % 4;
    if (kind === 0) {
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.lineTo(0, -12);
      ctx.stroke();
      for (let i = -8; i <= 6; i += 5) {
        ctx.beginPath();
        ctx.ellipse(-5, i, 5, 2, -0.4, 0, Math.PI * 2);
        ctx.ellipse(5, i, 5, 2, 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (kind === 1) {
      for (let p = 0; p < 5; p++) {
        ctx.save();
        ctx.rotate((p / 5) * Math.PI * 2);
        ctx.beginPath();
        ctx.ellipse(0, -7, 3.2, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 2) {
      ctx.beginPath();
      ctx.moveTo(0, 11);
      ctx.quadraticCurveTo(-10, 0, 0, -11);
      ctx.quadraticCurveTo(10, 0, 0, 11);
      ctx.fill();
      ctx.stroke();
    } else {
      for (let p = 0; p < 4; p++) {
        ctx.save();
        ctx.rotate((p / 4) * Math.PI * 2 + Math.PI / 4);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -11);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -11, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawConstellation(x, y, idx, isAligned) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = isAligned ? "#ffe394" : "#9bd8ff";
    ctx.fillStyle = "#ffffff";
    ctx.lineWidth = 1.1;

    const patterns = [
      [[-8, -6], [0, -10], [8, -2], [2, 8]],
      [[-7, 6], [-2, -4], [5, -8], [8, 4]],
      [[0, -10], [-7, 0], [0, 8], [7, 0]],
      [[-8, -4], [0, 0], [8, -6], [4, 8]],
    ];
    const pts = patterns[idx % patterns.length];

    ctx.beginPath();
    pts.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p[0], p[1]);
      else ctx.lineTo(p[0], p[1]);
    });
    ctx.stroke();

    for (const p of pts) {
      ctx.beginPath();
      ctx.arc(p[0], p[1], 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSigil(x, y, idx, isAligned) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = isAligned ? "#ffe394" : "rgba(255, 215, 140, 0.85)";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.stroke();
    if (idx === 0) {
      ctx.fillStyle = "#ffe394";
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(5, 0);
      ctx.lineTo(0, 8);
      ctx.lineTo(-5, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // --- Render Loop ---

  let lastTime = performance.now();

  function render(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    state.time = now * 0.001;

    const { w, h, cx, cy, maxR } = state;
    ctx.clearRect(0, 0, w, h);

    // Subtle radial glow behind planisphere
    const bgGlow = ctx.createRadialGradient(cx, cy, maxR * 0.1, cx, cy, maxR * 1.25);
    bgGlow.addColorStop(0, state.solved ? "rgba(110, 255, 215, 0.22)" : "rgba(80, 200, 195, 0.09)");
    bgGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = bgGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * 1.25, 0, Math.PI * 2);
    ctx.fill();

    const activeCoupling = state.activeRing !== -1
      ? rings[state.activeRing].coupling
      : state.hoverRing !== -1
        ? rings[state.hoverRing].coupling
        : null;

    // Draw each concentric ring
    rings.forEach((ring, rIdx) => {
      const rIn = ring.innerRatio * maxR;
      const rOut = ring.outerRatio * maxR;
      const midR = (rIn + rOut) * 0.5;
      const isHovered = state.hoverRing === rIdx || state.activeRing === rIdx;
      const isLinked = activeCoupling && activeCoupling[rIdx] !== 0 && !isHovered;
      const isAligned = Math.abs(normAngle(ring.angle - ring.target)) < 0.08;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ring.angle);

      ctx.beginPath();
      ctx.arc(0, 0, rOut, 0, Math.PI * 2);
      ctx.arc(0, 0, rIn, 0, Math.PI * 2, true);
      ctx.fillStyle = ring.fill;
      ctx.fill();

      ctx.lineWidth = isHovered ? 2.6 : isLinked ? 2.0 : 1.4;
      ctx.strokeStyle = isAligned
        ? "rgba(255, 227, 148, 0.8)"
        : isLinked
          ? "rgba(143, 245, 212, 0.7)"
          : ring.stroke;
      ctx.stroke();

      for (let i = 0; i < SECTORS; i++) {
        const a = i * SECTOR_ANGLE - Math.PI / 2;
        const sx = Math.cos(a) * midR;
        const sy = Math.sin(a) * midR;

        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(a + Math.PI / 2);

        if (ring.type === "flora") {
          drawPressedFloraSymbol(0, 0, i, isAligned && i === 0);
        } else if (ring.type === "constellation") {
          drawConstellation(0, 0, i, isAligned && i === 0);
        } else {
          drawSigil(0, 0, i, isAligned && i === 0);
        }
        ctx.restore();
      }

      ctx.restore();
    });

    // Center core medallion
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    ctx.arc(0, 0, maxR * 0.19, 0, Math.PI * 2);
    ctx.fillStyle = "#0a1c22";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = state.solved ? "#ffe394" : "rgba(170, 235, 220, 0.45)";
    ctx.stroke();

    // Fixed top meridian indicator
    ctx.beginPath();
    ctx.moveTo(0, -maxR * 1.03);
    ctx.lineTo(-7, -maxR * 1.08);
    ctx.lineTo(7, -maxR * 1.08);
    ctx.closePath();
    ctx.fillStyle = state.solved ? "#ffe394" : "#8ff5d4";
    ctx.fill();

    // Meridian alignment beam
    ctx.strokeStyle = state.solved
      ? "rgba(255, 227, 148, 0.65)"
      : "rgba(143, 245, 212, 0.16)";
    ctx.lineWidth = state.solved ? 2.4 : 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(0, -maxR * 1.02);
    ctx.lineTo(0, -maxR * 0.19);
    ctx.stroke();
    ctx.restore();

    // Reward particles
    if (state.rewardParticles.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = state.rewardParticles.length - 1; i >= 0; i--) {
        const p = state.rewardParticles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.97;
        p.vy *= 0.97;
        p.life -= 0.55 * dt;
        if (p.life <= 0) {
          state.rewardParticles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.col;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    requestAnimationFrame(render);
  }

  // --- Mouse / Pointer Controls ---

  function getRingAt(x, y) {
    const dx = x - state.cx;
    const dy = y - state.cy;
    const dist = Math.hypot(dx, dy) / state.maxR;
    for (let i = 0; i < rings.length; i++) {
      if (dist >= rings[i].innerRatio && dist <= rings[i].outerRatio) {
        return i;
      }
    }
    return -1;
  }

  canvas.addEventListener("pointerdown", (e) => {
    const idx = getRingAt(e.clientX, e.clientY);
    if (idx !== -1) {
      state.activeRing = idx;
      state.dragStartAngle = Math.atan2(e.clientY - state.cy, e.clientX - state.cx);
      state.startAngles = rings.map((r) => r.angle);
      canvas.classList.add("dragging");
      canvas.setPointerCapture(e.pointerId);
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    if (state.activeRing !== -1) {
      const currentAngle = Math.atan2(e.clientY - state.cy, e.clientX - state.cx);
      const delta = currentAngle - state.dragStartAngle;
      const coup = rings[state.activeRing].coupling;
      for (let i = 0; i < rings.length; i++) {
        rings[i].angle = state.startAngles[i] + delta * coup[i];
      }
      updateAlignment();
    } else {
      state.hoverRing = getRingAt(e.clientX, e.clientY);
    }
  });

  function endDrag() {
    if (state.activeRing !== -1) {
      let moved = false;
      for (let i = 0; i < rings.length; i++) {
        const snapped = Math.round(rings[i].angle / SECTOR_ANGLE) * SECTOR_ANGLE;
        if (Math.abs(snapped - state.startAngles[i]) > 0.05) {
          moved = true;
        }
        rings[i].angle = snapped;
      }
      if (moved) state.moves += 1;
      state.activeRing = -1;
      canvas.classList.remove("dragging");
      updateAlignment();
    }
  }

  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  btnScramble.addEventListener("click", scrambleRings);
  btnSolve.addEventListener("click", () => {
    for (const r of rings) r.angle = r.target;
    updateAlignment();
  });

  window.addEventListener("resize", resize);

  resize();
  scrambleRings();
  requestAnimationFrame(render);
})();
