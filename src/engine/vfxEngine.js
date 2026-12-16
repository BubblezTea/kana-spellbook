(function () {
  let canvas = null;
  let ctx = null;
  let effects = [];
  let animId = null;
  let lastTime = 0;

  function initArenaCanvas(canvasEl) {
    canvas = canvasEl;
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
  }

  function resizeCanvas() {
    if (!canvas || !canvas.parentElement) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function ensureLoop() {
    if (animId) return;
    lastTime = performance.now();
    animId = requestAnimationFrame(tick);
  }

  function getTargetCoords() {
    if (!canvas) return { sx: 140, sy: 140, tx: 520, ty: 140 };
    const stageRect = canvas.parentElement.getBoundingClientRect();
    const enemyEl = document.getElementById('yokaiArtBox');
    const playerEl = document.querySelector('.mageCrest');

    let tx = stageRect.width * 0.8;
    let ty = stageRect.height * 0.46;
    if (enemyEl) {
      const er = enemyEl.getBoundingClientRect();
      tx = er.left - stageRect.left + er.width * 0.5;
      ty = er.top - stageRect.top + er.height * 0.5;
    }

    let sx = stageRect.width * 0.2;
    let sy = stageRect.height * 0.48;
    if (playerEl) {
      const pr = playerEl.getBoundingClientRect();
      sx = pr.left - stageRect.left + pr.width * 0.5;
      sy = pr.top - stageRect.top + pr.height * 0.5;
    }

    return { sx, sy, tx, ty, w: stageRect.width, h: stageRect.height };
  }

  function shakeElement(el, intensity, rotDeg, durationMs) {
    if (!el) return;
    const start = performance.now();
    function frame(now) {
      const t = (now - start) / durationMs;
      if (t >= 1) {
        el.style.transform = '';
        return;
      }
      const decay = 1 - t;
      const dx = (Math.random() * 2 - 1) * intensity * decay;
      const dy = (Math.random() * 2 - 1) * intensity * decay;
      const rot = Math.sin(t * Math.PI * 5) * rotDeg * decay;
      el.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) rotate(${rot.toFixed(2)}deg)`;
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function recoilYokai(impactType, powerScale) {
    const enemyCard = document.getElementById('enemyFighter');
    const stage = document.getElementById('combatStage');
    if (!enemyCard) return;

    const s = Math.min(2.0, Math.max(0.9, powerScale || 1));

    if (impactType === 'slash') {
      const dir = Math.random() > 0.5 ? 1 : -1;
      enemyCard.style.transition = 'none';
      enemyCard.style.transform = `translateX(${22 * s}px) rotate(${15 * dir * s}deg) scale(1.06, 0.94)`;
      shakeElement(stage, 7 * s, 0.9 * s, 240);
    } else if (impactType === 'crush') {
      enemyCard.style.transition = 'none';
      enemyCard.style.transform = `translateY(${16 * s}px) translateX(${14 * s}px) rotate(${18 * s}deg) scale(1.2, 0.78)`;
      shakeElement(stage, 15 * s, 2.1 * s, 380);
    } else if (impactType === 'ensoNova') {
      enemyCard.style.transition = 'none';
      enemyCard.style.transform = `scale(${0.82 / Math.min(1.2, s)}) rotate(-20deg)`;
      setTimeout(() => {
        enemyCard.style.transform = `scale(${1.18 * Math.min(1.25, s)}) rotate(16deg)`;
      }, 65);
      shakeElement(stage, 11 * s, 1.5 * s, 300);
    } else if (impactType === 'galeFlurry') {
      enemyCard.style.transition = 'none';
      enemyCard.style.transform = `translateX(${18 * s}px) translateY(-10px) rotate(-14deg)`;
      shakeElement(stage, 6 * s, 0.8 * s, 220);
    } else {
      enemyCard.style.transition = 'none';
      enemyCard.style.transform = `translateY(-12px) rotate(11deg) scale(1.1)`;
      shakeElement(stage, 9 * s, 1.1 * s, 280);
    }

    enemyCard.classList.add('hitFlash');
    setTimeout(() => {
      enemyCard.classList.remove('hitFlash');
      enemyCard.style.transition = 'transform 0.42s cubic-bezier(0.22, 1, 0.36, 1)';
      enemyCard.style.transform = '';
    }, 135);
  }

  function triggerKanaAttackVfx(kana, impactType, powerScale) {
    resizeCanvas();
    const { sx, sy, tx, ty } = getTargetCoords();
    const scale = Math.min(2.0, Math.max(0.85, powerScale || 1));

    recoilYokai(impactType, scale);

    effects.push({
      kind: 'kanaStamp',
      kana,
      x: tx + (Math.random() * 28 - 14),
      y: ty + (Math.random() * 24 - 12),
      rot: (Math.random() * 34 - 17) * (Math.PI / 180),
      rotVel: (Math.random() > 0.5 ? 1 : -1) * 1.8,
      age: 0,
      life: 0.58,
      color: impactType === 'slash' ? '#ff6b6b'
        : impactType === 'crush' ? '#ffa94d'
        : impactType === 'ensoNova' ? '#e599f7'
        : impactType === 'galeFlurry' ? '#38d9a9'
        : '#f4c472',
      scale
    });

    if (impactType === 'slash') {
      const angle = (Math.random() > 0.5 ? -0.68 : -2.42) + (Math.random() * 0.25 - 0.12);
      effects.push({
        kind: 'slashArc',
        x: tx,
        y: ty,
        angle,
        len: 135 * scale,
        age: 0,
        life: 0.28,
        color: '#ff6b6b'
      });
      for (let i = 0; i < 22; i++) {
        const spAngle = angle + (Math.random() * 0.9 - 0.45);
        const spd = (180 + Math.random() * 340) * (Math.random() > 0.5 ? 1 : -1);
        effects.push({
          kind: 'spark',
          x: tx + (Math.random() * 24 - 12),
          y: ty + (Math.random() * 24 - 12),
          vx: Math.cos(spAngle) * spd,
          vy: Math.sin(spAngle) * spd,
          rot: Math.random() * Math.PI,
          rotVel: 9,
          size: 5 + Math.random() * 7,
          gravity: 120,
          age: 0,
          life: 0.36 + Math.random() * 0.18,
          color: i % 3 === 0 ? '#ffffff' : '#ff8787'
        });
      }
    } else if (impactType === 'crush') {
      effects.push({
        kind: 'shockRing',
        x: tx,
        y: ty + 10,
        maxR: 125 * scale,
        lineW: 9,
        age: 0,
        life: 0.42,
        color: '#ffa94d'
      });
      effects.push({
        kind: 'shockRing',
        x: tx,
        y: ty + 10,
        maxR: 82 * scale,
        lineW: 5,
        age: -0.05,
        life: 0.38,
        color: '#ffd43b'
      });
      for (let i = 0; i < 24; i++) {
        const a = -Math.PI + Math.random() * Math.PI;
        const spd = 140 + Math.random() * 280;
        effects.push({
          kind: 'shard',
          x: tx,
          y: ty + 8,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 90,
          rot: Math.random() * 6,
          rotVel: (Math.random() * 2 - 1) * 14,
          size: 7 + Math.random() * 9,
          gravity: 680,
          age: 0,
          life: 0.52 + Math.random() * 0.2,
          color: i % 2 === 0 ? '#ffa94d' : '#ff6b6b'
        });
      }
    } else if (impactType === 'ensoNova') {
      effects.push({
        kind: 'ensoSpin',
        x: tx,
        y: ty,
        maxR: 98 * scale,
        rot: 0,
        age: 0,
        life: 0.48,
        color: '#e599f7'
      });
      for (let i = 0; i < 30; i++) {
        const a = (i / 30) * Math.PI * 2;
        const spd = 160 + Math.random() * 190;
        effects.push({
          kind: 'spark',
          x: tx,
          y: ty,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          rot: a,
          rotVel: 12,
          size: 6 + Math.random() * 6,
          gravity: 0,
          age: 0,
          life: 0.44 + Math.random() * 0.15,
          color: i % 2 === 0 ? '#da77f2' : '#ffd43b'
        });
      }
    } else if (impactType === 'galeFlurry') {
      for (let b = 0; b < 3; b++) {
        effects.push({
          kind: 'crescentWave',
          sx,
          sy: sy + (b - 1) * 28,
          tx,
          ty: ty + (b - 1) * 16,
          age: -b * 0.045,
          life: 0.28,
          color: b === 1 ? '#63e6be' : '#38d9a9'
        });
      }
      for (let i = 0; i < 20; i++) {
        const a = (Math.random() * 2 - 1) * 1.2;
        const spd = 190 + Math.random() * 220;
        effects.push({
          kind: 'shard',
          x: tx - 10,
          y: ty,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          rot: Math.random() * 6,
          rotVel: 15,
          size: 5 + Math.random() * 6,
          gravity: -40,
          age: 0,
          life: 0.42,
          color: '#38d9a9'
        });
      }
    } else {
      effects.push({
        kind: 'hexSeal',
        x: tx,
        y: ty,
        radius: 76 * scale,
        age: 0,
        life: 0.54,
        color: '#f4c472'
      });
      effects.push({
        kind: 'lightPillar',
        x: tx,
        y: ty,
        w: 68 * scale,
        age: 0,
        life: 0.45,
        color: '#ffd43b'
      });
    }

    ensureLoop();
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (!ctx || !canvas) {
      animId = null;
      return;
    }

    const dpr = window.devicePixelRatio || 1;
    const lw = canvas.width / dpr;
    const lh = canvas.height / dpr;
    ctx.clearRect(0, 0, lw, lh);

    const alive = [];
    for (let i = 0; i < effects.length; i++) {
      const fx = effects[i];
      fx.age += dt;
      if (fx.age < 0) {
        alive.push(fx);
        continue;
      }
      if (fx.age >= fx.life) continue;
      alive.push(fx);

      const p = fx.age / fx.life;
      const alpha = 1 - p;

      ctx.save();

      if (fx.kind === 'slashArc') {
        ctx.translate(fx.x, fx.y);
        ctx.rotate(fx.angle);
        const sweep = Math.min(1, p * 2.4);
        ctx.globalAlpha = alpha;
        ctx.shadowColor = fx.color;
        ctx.shadowBlur = 18;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 11 * (1 - p * 0.7);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-fx.len, 0);
        ctx.quadraticCurveTo(0, -24, -fx.len + fx.len * 2 * sweep, 0);
        ctx.stroke();

        ctx.strokeStyle = fx.color;
        ctx.lineWidth = 20 * (1 - p * 0.65);
        ctx.globalAlpha = alpha * 0.55;
        ctx.stroke();
      } else if (fx.kind === 'shockRing') {
        const r = 14 + fx.maxR * (1 - Math.pow(1 - p, 3));
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = fx.lineW * (1 - p * 0.75);
        ctx.shadowColor = fx.color;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, r, 0, Math.PI * 2);
        ctx.stroke();
      } else if (fx.kind === 'ensoSpin') {
        const r = fx.maxR * (0.45 + 0.65 * Math.sin(p * Math.PI));
        ctx.translate(fx.x, fx.y);
        ctx.rotate(p * Math.PI * 2.6);
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = 10 * (1 - p * 0.5);
        ctx.lineCap = 'round';
        ctx.shadowColor = fx.color;
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0.25, Math.PI * 1.85);
        ctx.stroke();
      } else if (fx.kind === 'crescentWave') {
        const cx = fx.sx + (fx.tx - fx.sx) * p;
        const cy = fx.sy + (fx.ty - fx.sy) * p - Math.sin(p * Math.PI) * 32;
        ctx.translate(cx, cy);
        ctx.rotate(p * 8);
        ctx.globalAlpha = Math.sin(p * Math.PI);
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = 7;
        ctx.shadowColor = fx.color;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(0, 0, 26, -0.9, 0.9);
        ctx.stroke();
      } else if (fx.kind === 'hexSeal') {
        ctx.translate(fx.x, fx.y);
        ctx.rotate(p * Math.PI * 0.85);
        const s = 0.65 + 0.45 * (1 - Math.pow(1 - p, 3));
        ctx.scale(s, s);
        ctx.globalAlpha = alpha * 0.9;
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = 3;
        ctx.shadowColor = fx.color;
        ctx.shadowBlur = 14;
        ctx.strokeRect(-fx.radius * 0.65, -fx.radius * 0.65, fx.radius * 1.3, fx.radius * 1.3);
        ctx.rotate(Math.PI * 0.25);
        ctx.strokeRect(-fx.radius * 0.65, -fx.radius * 0.65, fx.radius * 1.3, fx.radius * 1.3);
      } else if (fx.kind === 'lightPillar') {
        const w = fx.w * (1 - p * 0.7);
        const grad = ctx.createLinearGradient(fx.x - w * 0.5, 0, fx.x + w * 0.5, 0);
        grad.addColorStop(0, 'rgba(244, 196, 114, 0)');
        grad.addColorStop(0.5, `rgba(255, 232, 168, ${(alpha * 0.65).toFixed(2)})`);
        grad.addColorStop(1, 'rgba(244, 196, 114, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(fx.x - w * 0.5, 0, w, lh);
      } else if (fx.kind === 'spark' || fx.kind === 'shard') {
        fx.x += fx.vx * dt;
        fx.y += fx.vy * dt;
        fx.vy += (fx.gravity || 0) * dt;
        fx.rot += fx.rotVel * dt;
        ctx.translate(fx.x, fx.y);
        ctx.rotate(fx.rot);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = fx.color;
        ctx.shadowColor = fx.color;
        ctx.shadowBlur = 8;
        if (fx.kind === 'spark') {
          ctx.beginPath();
          ctx.moveTo(-fx.size, 0);
          ctx.lineTo(0, -fx.size * 0.35);
          ctx.lineTo(fx.size, 0);
          ctx.lineTo(0, fx.size * 0.35);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillRect(-fx.size * 0.5, -fx.size * 0.5, fx.size, fx.size * 0.7);
        }
      } else if (fx.kind === 'kanaStamp') {
        const pop = p < 0.22 ? 1.8 - (p / 0.22) * 0.75 : 1.05 + p * 0.2;
        ctx.translate(fx.x, fx.y - p * 26);
        ctx.rotate(fx.rot + p * fx.rotVel * 0.25);
        ctx.scale(pop * fx.scale, pop * fx.scale);
        ctx.globalAlpha = p > 0.7 ? (1 - p) / 0.3 : 1;
        ctx.font = '900 44px "Yu Gothic UI", "Meiryo", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = fx.color;
        ctx.shadowBlur = 20;
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#141120';
        ctx.strokeText(fx.kana, 0, 0);
        ctx.fillStyle = '#fff9ec';
        ctx.fillText(fx.kana, 0, 0);
      }

      ctx.restore();
    }

    effects = alive;
    if (effects.length > 0) {
      animId = requestAnimationFrame(tick);
    } else {
      animId = null;
    }
  }

  window.vfxEngine = {
    initArenaCanvas,
    triggerKanaAttackVfx,
    shakeElement
  };
})();
