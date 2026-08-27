(function () {
  'use strict';

  const canvas = document.getElementById('canvas');
  const ctx = canvas.getContext('2d');
  let W = window.innerWidth;
  let H = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  const mouse = {
    x: W / 2,
    y: H * 0.45,
    prevX: W / 2,
    prevY: H * 0.45,
    vx: 0,
    vy: 0,
    down: false,
    active: false
  };

  let currentColor = 'cyan';
  let soundEnabled = true;

  const PALETTES = {
    cyan: {
      primary: '#38bdf8',
      secondary: '#6366f1',
      tertiary: '#c084fc',
      core: '#f0f9ff',
      glow: 'rgba(56, 189, 248, 0.45)'
    },
    magenta: {
      primary: '#f43f5e',
      secondary: '#ec4899',
      tertiary: '#fbbf24',
      core: '#fff1f2',
      glow: 'rgba(244, 63, 94, 0.45)'
    },
    violet: {
      primary: '#a855f7',
      secondary: '#7c3aed',
      tertiary: '#38bdf8',
      core: '#faf5ff',
      glow: 'rgba(168, 85, 247, 0.45)'
    },
    emerald: {
      primary: '#34d399',
      secondary: '#059669',
      tertiary: '#38bdf8',
      core: '#ecfdf5',
      glow: 'rgba(52, 211, 153, 0.45)'
    },
    gold: {
      primary: '#fbbf24',
      secondary: '#f97316',
      tertiary: '#f43f5e',
      core: '#fffbeb',
      glow: 'rgba(251, 191, 36, 0.45)'
    }
  };

  const marineSnow = [];
  const shockwaves = [];
  const sparks = [];
  const stardustWake = [];
  const waterTrails = [];
  const bgJellies = [];

  function initSnow() {
    marineSnow.length = 0;
    for (let i = 0; i < 110; i++) {
      marineSnow.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.3,
        vy: 0.15 + Math.random() * 0.35,
        r: 0.8 + Math.random() * 2.2,
        alpha: 0.15 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  function initBgJellies() {
    bgJellies.length = 0;
    for (let i = 0; i < 3; i++) {
      bgJellies.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 18 + Math.random() * 14,
        alpha: 0.12 + Math.random() * 0.14,
        pulsePhase: Math.random() * Math.PI * 2,
        pulseSpeed: 0.015 + Math.random() * 0.01,
        vy: -0.2 - Math.random() * 0.2,
        vx: (Math.random() - 0.5) * 0.15
      });
    }
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initSnow();
    initBgJellies();
  }
  window.addEventListener('resize', resize);
  resize();

  let audioCtx = null;

  function initAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  }

  const Sound = {
    pulse() {
      if (!soundEnabled) return;
      initAudio();
      if (!audioCtx) return;
      try {
        const t = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(75, t);
        osc.frequency.exponentialRampToValueAtTime(140, t + 0.14);
        osc.frequency.exponentialRampToValueAtTime(50, t + 0.55);

        gain.gain.setValueAtTime(0.01, t);
        gain.gain.linearRampToValueAtTime(0.07, t + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);

        osc.connect(gain).connect(audioCtx.destination);
        osc.start(t);
        osc.stop(t + 0.55);
      } catch (e) {}
    },

    chime() {
      if (!soundEnabled) return;
      initAudio();
      if (!audioCtx) return;
      try {
        const t = audioCtx.currentTime;
        const chords = [523.25, 659.25, 783.99, 1046.50];
        chords.forEach((freq, idx) => {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t + idx * 0.03);

          gain.gain.setValueAtTime(0.01, t + idx * 0.03);
          gain.gain.linearRampToValueAtTime(0.05, t + idx * 0.03 + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.03 + 0.85);

          osc.connect(gain).connect(audioCtx.destination);
          osc.start(t + idx * 0.03);
          osc.stop(t + idx * 0.03 + 0.85);
        });
      } catch (e) {}
    }
  };

  class Aurelia {
    constructor(x, y, radius = 58, isBaby = false) {
      this.x = x;
      this.y = y;
      this.baseRadius = radius;
      this.isBaby = isBaby;

      this.vx = 0;
      this.vy = 0;
      this.angle = -Math.PI / 2;
      this.targetAngle = -Math.PI / 2;

      this.pulsePhase = Math.random() * Math.PI * 2;
      this.pulseSpeed = isBaby ? 0.048 : 0.038;
      this.contraction = 0;
      this.flashGlow = 0;

      this.oralArms = [];
      const armCount = isBaby ? 2 : 4;
      const armSegs = isBaby ? 12 : 18;
      const segLen = isBaby ? 4.5 : 7;
      for (let a = 0; a < armCount; a++) {
        const arm = [];
        for (let s = 0; s < armSegs; s++) {
          arm.push({ x: this.x, y: this.y + s * segLen, vx: 0, vy: 0 });
        }
        this.oralArms.push(arm);
      }

      this.tentacles = [];
      const tentCount = isBaby ? 10 : 24;
      const tentSegs = isBaby ? 14 : 22;
      const tSegLen = isBaby ? 5.5 : 8;
      for (let t = 0; t < tentCount; t++) {
        const tent = [];
        for (let s = 0; s < tentSegs; s++) {
          tent.push({ x: this.x, y: this.y + s * tSegLen, vx: 0, vy: 0 });
        }
        this.tentacles.push(tent);
      }
    }

    dash(power = 6.5) {
      this.vx += Math.cos(this.angle) * power;
      this.vy += Math.sin(this.angle) * power;
      this.triggerFlash();
    }

    triggerFlash() {
      this.flashGlow = 1.0;
      Sound.chime();
      for (let i = 0; i < (this.isBaby ? 10 : 20); i++) {
        sparks.push({
          x: this.x + (Math.random() - 0.5) * (this.baseRadius * 0.8),
          y: this.y + (Math.random() - 0.5) * (this.baseRadius * 0.8),
          vx: (Math.random() - 0.5) * 5,
          vy: (Math.random() - 0.5) * 5,
          life: 0,
          maxLife: 42,
          color: PALETTES[currentColor].primary
        });
      }
    }

    update(targetX, targetY) {
      const dx = targetX - this.x;
      const dy = targetY - this.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 8) {
        this.targetAngle = Math.atan2(dy, dx);
      }

      let diff = this.targetAngle - this.angle;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      this.angle += diff * (this.isBaby ? 0.14 : 0.11);

      this.pulsePhase += this.pulseSpeed;
      const prevContraction = this.contraction;
      this.contraction = Math.pow(Math.max(0, Math.sin(this.pulsePhase)), 1.6);

      if (this.contraction > 0.80 && prevContraction <= 0.80) {
        const speedBoost = Math.min(dist * 0.035, 4.0);
        const thrust = this.isBaby ? (2.8 + speedBoost * 0.8) : (3.8 + speedBoost);
        this.vx += Math.cos(this.angle) * thrust;
        this.vy += Math.sin(this.angle) * thrust;

        if (!this.isBaby) {
          Sound.pulse();
          for (let i = 0; i < 5; i++) {
            stardustWake.push({
              x: this.x - Math.cos(this.angle) * this.baseRadius * 0.6 + (Math.random() - 0.5) * 20,
              y: this.y - Math.sin(this.angle) * this.baseRadius * 0.6 + (Math.random() - 0.5) * 20,
              vx: -Math.cos(this.angle) * (1.5 + Math.random() * 2) + (Math.random() - 0.5),
              vy: -Math.sin(this.angle) * (1.5 + Math.random() * 2) + (Math.random() - 0.5),
              r: 1.5 + Math.random() * 2.2,
              life: 0,
              maxLife: 40,
              color: PALETTES[currentColor].primary
            });
          }
        }
      }

      this.vx *= 0.94;
      this.vy *= 0.94;
      this.x += this.vx;
      this.y += this.vy;

      this.y += Math.sin(Date.now() * 0.0015 + this.pulsePhase) * 0.2;

      const pad = this.baseRadius;
      if (this.x < pad) this.vx += 0.4;
      if (this.x > W - pad) this.vx -= 0.4;
      if (this.y < pad) this.vy += 0.4;
      if (this.y > H - pad) this.vy -= 0.4;

      if (this.flashGlow > 0) this.flashGlow *= 0.95;

      const cosA = Math.cos(this.angle);
      const sinA = Math.sin(this.angle);
      const perpX = -sinA;
      const perpY = cosA;

      this.oralArms.forEach((arm, aIdx) => {
        const spread = ((aIdx - (this.oralArms.length - 1) / 2) / (this.oralArms.length || 1)) * (this.baseRadius * 0.4);
        let parentX = this.x + perpX * spread - cosA * (this.baseRadius * 0.1);
        let parentY = this.y + perpY * spread - sinA * (this.baseRadius * 0.1);

        arm.forEach((seg, sIdx) => {
          if (sIdx === 0) {
            seg.x = parentX;
            seg.y = parentY;
          } else {
            const wave = Math.sin(Date.now() * 0.005 + aIdx * 1.4 + sIdx * 0.4) * (2.4 + sIdx * 0.4);
            const tx = parentX - cosA * (this.isBaby ? 4.5 : 7.5) + perpX * wave;
            const ty = parentY - sinA * (this.isBaby ? 4.5 : 7.5) + perpY * wave;

            seg.x += (tx - seg.x) * 0.38;
            seg.y += (ty - seg.y) * 0.38;

            parentX = seg.x;
            parentY = seg.y;
          }
        });
      });

      this.tentacles.forEach((tent, tIdx) => {
        const tRatio = (tIdx / (this.tentacles.length - 1 || 1)) * 2 - 1;
        const rimOffset = tRatio * (this.baseRadius * (1 - this.contraction * 0.28) * 0.92);
        let rootX = this.x + perpX * rimOffset - cosA * (this.baseRadius * 0.05);
        let rootY = this.y + perpY * rimOffset - sinA * (this.baseRadius * 0.05);

        tent.forEach((seg, sIdx) => {
          if (sIdx === 0) {
            seg.x = rootX;
            seg.y = rootY;
          } else {
            const wave = Math.sin(Date.now() * 0.004 + tIdx * 0.7 + sIdx * 0.3) * (1.3 + sIdx * 0.22);
            const tx = rootX - cosA * (this.isBaby ? 5.5 : 8.5) + perpX * wave;
            const ty = rootY - sinA * (this.isBaby ? 5.5 : 8.5) + perpY * wave;

            seg.x += (tx - seg.x) * 0.34;
            seg.y += (ty - seg.y) * 0.34;

            rootX = seg.x;
            rootY = seg.y;
          }
        });
      });
    }

    draw() {
      const p = PALETTES[currentColor];
      ctx.save();

      this.tentacles.forEach((tent, tIdx) => {
        ctx.beginPath();
        ctx.moveTo(tent[0].x, tent[0].y);
        for (let i = 1; i < tent.length - 1; i++) {
          const xc = (tent[i].x + tent[i + 1].x) / 2;
          const yc = (tent[i].y + tent[i + 1].y) / 2;
          ctx.quadraticCurveTo(tent[i].x, tent[i].y, xc, yc);
        }

        const tentAlpha = (0.24 + (tIdx % 3) * 0.12 + this.flashGlow * 0.4) * (this.isBaby ? 0.75 : 1);
        ctx.strokeStyle = p.primary;
        ctx.globalAlpha = tentAlpha;
        ctx.lineWidth = this.isBaby ? 0.9 : 1.3;
        ctx.stroke();

        if (tIdx % 2 === 0 && tent.length > 0) {
          const tip = tent[tent.length - 1];
          ctx.fillStyle = p.core;
          ctx.globalAlpha = 0.65 + this.flashGlow * 0.35;
          ctx.beginPath();
          ctx.arc(tip.x, tip.y, this.isBaby ? 1.1 : 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      this.oralArms.forEach((arm) => {
        ctx.beginPath();
        ctx.moveTo(arm[0].x, arm[0].y);
        for (let i = 1; i < arm.length - 1; i++) {
          const xc = (arm[i].x + arm[i + 1].x) / 2;
          const yc = (arm[i].y + arm[i + 1].y) / 2;
          ctx.quadraticCurveTo(arm[i].x, arm[i].y, xc, yc);
        }

        ctx.strokeStyle = p.tertiary;
        ctx.globalAlpha = 0.48 + this.flashGlow * 0.4;
        ctx.lineWidth = this.isBaby ? 2.2 : 4.2;
        ctx.lineCap = 'round';
        ctx.stroke();

        ctx.strokeStyle = p.core;
        ctx.globalAlpha = 0.7;
        ctx.lineWidth = this.isBaby ? 1.0 : 1.6;
        ctx.stroke();
      });

      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle + Math.PI / 2);

      const radW = this.baseRadius * (1 - this.contraction * 0.28);
      const radH = this.baseRadius * (0.85 + this.contraction * 0.35);

      const aura = ctx.createRadialGradient(0, 0, 5, 0, 0, radW * 1.6);
      aura.addColorStop(0, p.glow);
      aura.addColorStop(0.65, p.glow);
      aura.addColorStop(1, 'transparent');
      ctx.fillStyle = aura;
      ctx.globalAlpha = 0.45 + this.flashGlow * 0.55;
      ctx.beginPath();
      ctx.ellipse(0, 0, radW * 1.6, radH * 1.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-radW, 0);
      ctx.bezierCurveTo(-radW * 0.95, -radH * 1.3, radW * 0.95, -radH * 1.3, radW, 0);
      ctx.bezierCurveTo(radW * 0.6, radH * 0.22, -radW * 0.6, radH * 0.22, -radW, 0);
      ctx.closePath();

      const bellGrad = ctx.createRadialGradient(0, -radH * 0.4, 2, 0, -radH * 0.2, radW);
      bellGrad.addColorStop(0, p.core);
      bellGrad.addColorStop(0.4, p.secondary);
      bellGrad.addColorStop(0.8, p.primary);
      bellGrad.addColorStop(1, 'transparent');

      ctx.fillStyle = bellGrad;
      ctx.globalAlpha = 0.44 + this.flashGlow * 0.4;
      ctx.fill();

      ctx.strokeStyle = p.primary;
      ctx.lineWidth = this.isBaby ? 1.3 : 2.0;
      ctx.globalAlpha = 0.8 + this.flashGlow * 0.2;
      ctx.stroke();

      ctx.strokeStyle = p.secondary;
      ctx.lineWidth = 1.0;
      ctx.globalAlpha = 0.35;
      for (let a = -0.8; a <= 0.8; a += 0.3) {
        ctx.beginPath();
        ctx.moveTo(0, -radH * 0.7);
        ctx.quadraticCurveTo(Math.sin(a) * radW * 0.4, -radH * 0.3, Math.sin(a) * radW * 0.9, 0);
        ctx.stroke();
      }

      const gonadR = this.baseRadius * 0.22;
      const gonadDist = this.baseRadius * 0.32;
      const cloverAngles = [-0.7, -0.25, 0.25, 0.7];

      cloverAngles.forEach(ang => {
        const gx = Math.sin(ang) * gonadDist;
        const gy = -radH * 0.45 + Math.cos(ang) * (gonadDist * 0.4);

        ctx.fillStyle = p.tertiary;
        ctx.globalAlpha = 0.55 + Math.sin(this.pulsePhase * 2) * 0.2 + this.flashGlow * 0.4;
        ctx.beginPath();
        ctx.ellipse(gx, gy, gonadR, gonadR * 0.7, ang, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = p.core;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(gx, gy, gonadR * 0.35, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.fillStyle = p.core;
      ctx.globalAlpha = 0.85;
      for (let r = -radW * 0.9; r <= radW * 0.9; r += radW * 0.3) {
        ctx.beginPath();
        ctx.arc(r, 0, this.isBaby ? 1.0 : 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  const motherJelly = new Aurelia(W / 2, H * 0.5, 60, false);
  let babyJelly = null;

  function spawnShockwave(x, y) {
    shockwaves.push({
      x,
      y,
      r: 10,
      maxR: 160,
      alpha: 0.9,
      color: PALETTES[currentColor].primary
    });

    for (let i = 0; i < 14; i++) {
      sparks.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 5,
        vy: (Math.random() - 0.5) * 5,
        life: 0,
        maxLife: 35,
        color: PALETTES[currentColor].core
      });
    }
  }

  function onPointerMove(px, py) {
    mouse.vx = px - mouse.x;
    mouse.vy = py - mouse.y;
    mouse.x = px;
    mouse.y = py;
    mouse.active = true;

    if (Math.hypot(mouse.vx, mouse.vy) > 3) {
      waterTrails.push({
        x: px,
        y: py,
        alpha: 0.5,
        r: 2.5 + Math.random() * 2.5,
        color: PALETTES[currentColor].primary
      });
      if (waterTrails.length > 30) waterTrails.shift();
    }
  }

  function onPointerDown(px, py) {
    initAudio();
    mouse.down = true;
    mouse.x = px;
    mouse.y = py;
    mouse.active = true;

    spawnShockwave(px, py);
    motherJelly.dash(5.5);
  }

  function onPointerUp() {
    mouse.down = false;
  }

  let lastTapTime = 0;
  function handleDoubleTap(px, py) {
    initAudio();
    if (!babyJelly) {
      babyJelly = new Aurelia(px, py, 24, true);
    } else {
      babyJelly.x = px;
      babyJelly.y = py;
      babyJelly.vx = (Math.random() - 0.5) * 4;
      babyJelly.vy = (Math.random() - 0.5) * 4;
    }

    babyJelly.triggerFlash();
    motherJelly.triggerFlash();
    spawnShockwave(px, py);

    for (let i = 0; i < 22; i++) {
      sparks.push({
        x: px + (Math.random() - 0.5) * 30,
        y: py + (Math.random() - 0.5) * 30,
        vx: (Math.random() - 0.5) * 7,
        vy: (Math.random() - 0.5) * 7,
        life: 0,
        maxLife: 45,
        color: PALETTES[currentColor].core
      });
    }
  }

  window.addEventListener('mousemove', e => onPointerMove(e.clientX, e.clientY));
  window.addEventListener('mousedown', e => {
    const now = Date.now();
    if (now - lastTapTime < 300) {
      handleDoubleTap(e.clientX, e.clientY);
    } else {
      onPointerDown(e.clientX, e.clientY);
    }
    lastTapTime = now;
  });
  window.addEventListener('mouseup', onPointerUp);

  window.addEventListener('touchmove', e => {
    if (e.touches.length > 0) {
      onPointerMove(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: true });

  window.addEventListener('touchstart', e => {
    if (e.touches.length > 0) {
      const now = Date.now();
      const tx = e.touches[0].clientX;
      const ty = e.touches[0].clientY;
      if (now - lastTapTime < 300) {
        handleDoubleTap(tx, ty);
      } else {
        onPointerDown(tx, ty);
      }
      lastTapTime = now;
    }
  }, { passive: true });

  window.addEventListener('touchend', onPointerUp);

  document.querySelectorAll('.color-orb').forEach(btn => {
    btn.addEventListener('click', () => {
      initAudio();
      document.querySelectorAll('.color-orb').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const col = btn.getAttribute('data-color');
      currentColor = col;
      motherJelly.triggerFlash();
      if (babyJelly) babyJelly.triggerFlash();
    });
  });

  let lastTime = performance.now();

  function render(now) {
    const dt = Math.min((now - lastTime) / 16.667, 3);
    lastTime = now;

    ctx.clearRect(0, 0, W, H);

    const p = PALETTES[currentColor];

    bgJellies.forEach(bj => {
      bj.y += bj.vy;
      bj.x += bj.vx;
      if (bj.y < -50) { bj.y = H + 50; bj.x = Math.random() * W; }
      if (bj.x < -50) bj.x = W + 50;
      if (bj.x > W + 50) bj.x = -50;

      bj.pulsePhase += bj.pulseSpeed;
      const pSin = Math.sin(bj.pulsePhase);
      const bRadW = bj.r * (1 - Math.max(0, pSin) * 0.25);
      const bRadH = bj.r * (0.85 + Math.max(0, pSin) * 0.3);

      ctx.save();
      ctx.translate(bj.x, bj.y);
      ctx.globalAlpha = bj.alpha * (0.7 + 0.3 * Math.sin(bj.pulsePhase));
      ctx.fillStyle = p.primary;

      ctx.beginPath();
      ctx.ellipse(0, 0, bRadW, bRadH, 0, 0, Math.PI * 2);
      ctx.fill();

      const bGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, bRadW * 1.5);
      bGlow.addColorStop(0, p.glow);
      bGlow.addColorStop(1, 'transparent');
      ctx.fillStyle = bGlow;
      ctx.beginPath();
      ctx.arc(0, 0, bRadW * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    marineSnow.forEach(m => {
      m.y -= m.vy;
      m.x += m.vx + Math.sin(m.phase + Date.now() * 0.002) * 0.35;
      if (m.y < 0) {
        m.y = H;
        m.x = Math.random() * W;
      }

      ctx.save();
      const alpha = m.alpha * (0.6 + 0.4 * Math.sin(m.phase + Date.now() * 0.003));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.primary;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    for (let i = waterTrails.length - 1; i >= 0; i--) {
      const wt = waterTrails[i];
      wt.alpha -= 0.025;
      if (wt.alpha <= 0) {
        waterTrails.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = wt.alpha;
      ctx.fillStyle = wt.color;
      ctx.beginPath();
      ctx.arc(wt.x, wt.y, wt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (let i = stardustWake.length - 1; i >= 0; i--) {
      const sw = stardustWake[i];
      sw.x += sw.vx;
      sw.y += sw.vy;
      sw.life++;
      const a = Math.max(0, 1 - sw.life / sw.maxLife);

      ctx.save();
      ctx.globalAlpha = a * 0.75;
      ctx.fillStyle = sw.color;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r * a, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (sw.life >= sw.maxLife) stardustWake.splice(i, 1);
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.r += (sw.maxR - sw.r) * 0.09 + 2.0;
      sw.alpha -= 0.024;

      ctx.save();
      ctx.globalAlpha = Math.max(0, sw.alpha);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      if (sw.alpha <= 0 || sw.r >= sw.maxR) shockwaves.splice(i, 1);
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.vx *= 0.95;
      sp.vy *= 0.95;
      sp.life++;
      const a = Math.max(0, 1 - sp.life / sp.maxLife);

      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 2.2 * a, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (sp.life >= sp.maxLife) sparks.splice(i, 1);
    }

    let tx = mouse.active ? mouse.x : (W / 2 + Math.sin(Date.now() * 0.001) * (W * 0.28));
    let ty = mouse.active ? mouse.y : (H * 0.48 + Math.cos(Date.now() * 0.0012) * (H * 0.18));

    motherJelly.update(tx, ty);
    motherJelly.draw();

    if (babyJelly) {
      const orbitAng = Date.now() * 0.0022;
      const orbitDist = 80 + Math.sin(Date.now() * 0.002) * 20;

      let bTargetX = motherJelly.x + Math.cos(orbitAng) * orbitDist;
      let bTargetY = motherJelly.y + Math.sin(orbitAng) * (orbitDist * 0.75);

      babyJelly.update(bTargetX, bTargetY);
      babyJelly.draw();
    }

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();