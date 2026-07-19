// ══════════════════════════════════════════════════════════
//  NeuraScan — Shared Utilities (loaded on every page)
// ══════════════════════════════════════════════════════════

// ── Custom Cursor ──────────────────────────────────────
function initCursor() {
  const outer = document.getElementById('cursorOuter');
  const inner = document.getElementById('cursorInner');
  if (!outer || !inner) return;

  let mx = 0, my = 0;
  const trail = [];

  for (let i = 0; i < 10; i++) {
    const d = document.createElement('div');
    d.style.cssText = `position:fixed;width:4px;height:4px;border-radius:50%;pointer-events:none;z-index:99998;transform:translate(-50%,-50%);transition:none;`;
    document.body.appendChild(d);
    trail.push({ el: d, x: 0, y: 0 });
  }

  const trailPos = Array(10).fill({ x: 0, y: 0 });

  document.addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
    outer.style.left = mx + 'px'; outer.style.top = my + 'px';
    inner.style.left = mx + 'px'; inner.style.top = my + 'px';

    // Reactive hue
    const hue = Math.round((mx / window.innerWidth) * 100 + 160);
    document.documentElement.style.setProperty('--hue', hue);
    outer.style.borderColor = `hsl(${hue},100%,55%)`;
    inner.style.background  = `hsl(${hue},100%,55%)`;
  });

  function animTrail() {
    trailPos.unshift({ x: mx, y: my });
    trailPos.length = 10;
    trail.forEach((t, i) => {
      const p = trailPos[i] || { x: 0, y: 0 };
      t.el.style.left = p.x + 'px';
      t.el.style.top  = p.y + 'px';
      t.el.style.opacity = ((1 - i / 10) * 0.3).toString();
      const hue = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hue')) || 190;
      t.el.style.background = `hsl(${hue},100%,55%)`;
      t.el.style.transform = `translate(-50%,-50%) scale(${1 - i * 0.08})`;
    });
    requestAnimationFrame(animTrail);
  }
  animTrail();

  document.addEventListener('mouseover', e => {
    if (e.target.matches('button,input,select,a,[onclick],[role="button"]')) {
      outer.style.width = '50px'; outer.style.height = '50px';
      outer.style.background = 'hsla(var(--hue),100%,55%,.07)';
    } else {
      outer.style.width = '36px'; outer.style.height = '36px';
      outer.style.background = 'transparent';
    }
  });
}

// ── 3D Background Canvas ───────────────────────────────
function initBgCanvas(canvasId = 'bgCanvas') {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let particles = [];
  let mx = window.innerWidth / 2, my = window.innerHeight / 2;

  document.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; });

  function resize() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
    initParticles();
  }

  function initParticles() {
    particles = [];
    for (let i = 0; i < 70; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        z: Math.random() * 400,
        vx: (Math.random() - .5) * .3,
        vy: (Math.random() - .5) * .3,
        vz: (Math.random() - .5) * .4,
        size: Math.random() * 1.8 + .4,
      });
    }
  }

  function draw() {
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    const hue = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hue')) || 190;

    // Grid
    ctx.strokeStyle = `hsla(${hue},80%,50%,.035)`;
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 48) { ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,h); ctx.stroke(); }
    for (let y = 0; y < h; y += 48) { ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(w,y); ctx.stroke(); }

    // Particles
    const cx = w/2 + (mx - w/2) * .02;
    const cy = h/2 + (my - h/2) * .02;

    for (const p of particles) {
      p.x += p.vx; p.y += p.vy; p.z += p.vz;
      if (p.x < 0) p.x = w; if (p.x > w) p.x = 0;
      if (p.y < 0) p.y = h; if (p.y > h) p.y = 0;
      if (p.z < 0) p.z = 400; if (p.z > 400) p.z = 0;

      const scale = 400 / (400 + p.z);
      const px = cx + (p.x - cx) * scale;
      const py = cy + (p.y - cy) * scale;
      const alpha = scale * .45;

      ctx.beginPath();
      ctx.arc(px, py, p.size * scale * 2, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${hue},90%,70%,${alpha})`;
      ctx.fill();
    }

    // Lines
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const pi = particles[i], pj = particles[j];
        const dx = pi.x - pj.x, dy = pi.y - pj.y;
        const dist = Math.sqrt(dx*dx + dy*dy);
        if (dist < 90) {
          const alpha = (1 - dist/90) * .04;
          ctx.strokeStyle = `hsla(${hue},80%,60%,${alpha})`;
          ctx.lineWidth = .5;
          ctx.beginPath(); ctx.moveTo(pi.x, pi.y); ctx.lineTo(pj.x, pj.y); ctx.stroke();
        }
      }
    }
    requestAnimationFrame(draw);
  }

  window.addEventListener('resize', resize);
  resize();
  draw();
}

// ── Clock ──────────────────────────────────────────────
function initClock(id = 'nsTime') {
  function tick() {
    const el = document.getElementById(id);
    if (el) el.textContent = new Date().toLocaleTimeString('en-IN', { hour12: false });
  }
  tick();
  setInterval(tick, 1000);
}

// ── Log helper ─────────────────────────────────────────
function addLog(containerId, msg, type = 'info') {
  const log = document.getElementById(containerId);
  if (!log) return;
  const item = document.createElement('div');
  item.style.cssText = 'display:flex;gap:10px;padding:7px 0;border-bottom:1px solid rgba(14,45,74,.4);animation:logIn .3s ease';
  const colors = { info:'var(--accent)', success:'var(--green)', warn:'var(--yellow)', error:'var(--red)' };
  item.innerHTML = `
    <div style="width:7px;height:7px;border-radius:50%;background:${colors[type]||colors.info};box-shadow:0 0 6px ${colors[type]||colors.info};margin-top:5px;flex-shrink:0"></div>
    <div style="flex:1">
      <div style="font-size:12px;color:var(--text);line-height:1.4">${msg}</div>
      <div style="font-family:'Share Tech Mono',monospace;font-size:9px;color:var(--muted)">${new Date().toLocaleTimeString()}</div>
    </div>`;
  log.insertBefore(item, log.firstChild);
  while (log.children.length > 50) log.lastChild.remove();
}

// ── Banner ─────────────────────────────────────────────
let _warnTimer;
function showBanner(msg, isError = true) {
  const banner = document.getElementById('warnBanner');
  const txt    = document.getElementById('warnText');
  if (!banner || !txt) return;
  txt.textContent = msg;
  banner.style.color = isError ? 'var(--red)' : 'var(--green)';
  banner.style.borderColor = isError ? 'var(--red)' : 'var(--green)';
  banner.style.background = isError ? 'rgba(255,26,75,.12)' : 'rgba(0,255,179,.1)';
  banner.classList.add('show');
  clearTimeout(_warnTimer);
  _warnTimer = setTimeout(() => banner.classList.remove('show'), 3500);
}

// ── Success Overlay ────────────────────────────────────
function showSuccess(name, detail, time, confetti = true) {
  const ov = document.getElementById('successOverlay');
  if (!ov) return;
  if (document.getElementById('sucName'))   document.getElementById('sucName').textContent   = name;
  if (document.getElementById('sucDetail')) document.getElementById('sucDetail').textContent = detail;
  if (document.getElementById('sucTime'))   document.getElementById('sucTime').textContent   = time;

  if (confetti) {
    const bg = document.getElementById('successBg');
    if (bg) {
      bg.innerHTML = '';
      for (let i = 0; i < 28; i++) {
        const p = document.createElement('div');
        const angle = (i / 28) * Math.PI * 2;
        const r = 80 + Math.random() * 140;
        p.style.cssText = `position:absolute;left:50%;top:50%;width:4px;height:4px;border-radius:50%;background:hsl(${130+i*5},100%,60%);--tx:${Math.cos(angle)*r}px;--ty:${Math.sin(angle)*r}px;animation:particle 1.5s ease-out ${Math.random()*.3}s forwards`;
        bg.appendChild(p);
      }
    }
  }
  ov.classList.add('show');
  setTimeout(() => ov.classList.remove('show'), 5000);
}

// ── Initials Avatar SVG ────────────────────────────────
function initialsAvatar(name, size = 40) {
  const parts = name.split(' ');
  const initials = parts.map(p => p[0]).join('').toUpperCase().slice(0, 2);
  const palette = ['#00b4ff','#00ffb3','#9b4dff','#ff5533','#ffcc00','#ff1a4b'];
  const color = palette[name.charCodeAt(0) % palette.length];
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" fill="${color}18"/><text x="${size/2}" y="${size*0.65}" text-anchor="middle" font-family="Orbitron,monospace" font-size="${size*0.3}" fill="${color}" font-weight="800">${initials}</text></svg>`;
}

// ── Global keyframe for particle ──────────────────────
const _style = document.createElement('style');
_style.textContent = `
  @keyframes particle { 0%{transform:translate(0,0) scale(1);opacity:1} 100%{transform:translate(var(--tx),var(--ty)) scale(0);opacity:0} }
  @keyframes logIn { from{opacity:0;transform:translateX(8px)} to{opacity:1;transform:none} }
`;
document.head.appendChild(_style);
