const ASCII_GLYPHS = ['1', 'x', 'o', '/'];
const BG_GLYPHS = ['1', 'x', 'o', '/', '+', '.', ':'];

// --- 1. Minimal Text Cipher Scramble ---
function scrambleText(el, targetText, duration = 420) {
  if (!el || el.dataset.scrambling === '1') return;
  el.dataset.scrambling = '1';
  const start = performance.now();
  const len = targetText.length;

  function step(now) {
    const p = Math.min(1, (now - start) / duration);
    const settled = Math.floor(p * len);
    let out = '';
    for (let i = 0; i < len; i++) {
      const ch = targetText[i];
      if (ch === ' ' || ch === '/' || ch === '_' || ch === '-') {
        out += ch;
      } else if (i < settled) {
        out += ch;
      } else {
        out += ASCII_GLYPHS[(Math.random() * ASCII_GLYPHS.length) | 0];
      }
    }
    el.textContent = out;
    if (p < 1) {
      requestAnimationFrame(step);
    } else {
      el.textContent = targetText;
      el.dataset.scrambling = '0';
    }
  }
  requestAnimationFrame(step);
}

function initScrambleTriggers() {
  document.querySelectorAll('[data-scramble]').forEach((el, idx) => {
    const text = el.dataset.scramble;
    setTimeout(() => scrambleText(el, text, 460), 80 + idx * 70);
    el.addEventListener('mouseenter', () => scrambleText(el, text, 320));
  });
}

// --- 2. Minimal Interactive Background ASCII Particles (Light Theme) ---
class BgAsciiField {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.mouse = { x: -9999, y: -9999, active: false };
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
  }

  init() {
    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('mousemove', (e) => {
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
      this.mouse.active = true;
    });
    window.addEventListener('mouseleave', () => {
      this.mouse.active = false;
    });
    this.loop(performance.now());
  }

  resize() {
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Sparse, calm particle field (~1 particle per 15,000 px^2)
    const count = Math.max(48, Math.min(140, Math.floor((this.w * this.h) / 15000)));
    this.particles = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * this.w,
      y: Math.random() * this.h,
      ox: 0,
      oy: 0,
      speedY: 10 + Math.random() * 18,
      baseAlpha: 0.09 + Math.random() * 0.11,
      glyph: BG_GLYPHS[i % BG_GLYPHS.length],
      seed: i * 97 + 13,
    }));
  }

  loop(now) {
    const ctx = this.ctx;
    const dt = 0.016;
    ctx.clearRect(0, 0, this.w, this.h);

    ctx.font = '11px KodeMono, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const tick = (now / 140) | 0;

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.y += p.speedY * dt;
      if (p.y > this.h + 16) {
        p.y = -16;
        p.x = Math.random() * this.w;
      }

      let targetOx = 0;
      let targetOy = 0;
      let highlight = 0;

      if (this.mouse.active) {
        const dx = p.x - this.mouse.x;
        const dy = p.y - this.mouse.y;
        const d2 = dx * dx + dy * dy;
        const rad = 140;
        if (d2 < rad * rad && d2 > 1) {
          const d = Math.sqrt(d2);
          const k = 1 - d / rad;
          targetOx = (dx / d) * k * 24;
          targetOy = (dy / d) * k * 24;
          highlight = k;
        }
      }

      // Smooth damped interpolation (zero bounce)
      p.ox += (targetOx - p.ox) * 0.14;
      p.oy += (targetOy - p.oy) * 0.14;

      const drawX = p.x + p.ox;
      const drawY = p.y + p.oy;
      const ch = highlight > 0.25 ? ASCII_GLYPHS[(tick + p.seed) & 3] : p.glyph;

      ctx.fillStyle = '#eef1f6';
      ctx.globalAlpha = p.baseAlpha * 0.85 + highlight * 0.28;
      ctx.fillText(ch, drawX, drawY);
    }

    ctx.globalAlpha = 1;
    requestAnimationFrame((t) => this.loop(t));
  }
}

// --- 3. Hero Stage: Crisp Glitch & Dissolve ASCII Renderer (Zero Bounce) ---
class HeroAsciiStage {
  constructor(canvas, labelEl, coordEl) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.labelEl = labelEl;
    this.coordEl = coordEl;
    this.shapes = [];
    this.prevNodes = [];
    this.currNodes = [];
    this.activeIdx = 0;
    this.transStart = 0;
    this.transDur = 760; // ms for dissolve + glitch morph
    this.mouse = { x: -9999, y: -9999, inside: false };
    this.autoTimer = null;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
  }

  async init() {
    const res = await fetch('/hero-shapes.json');
    this.shapes = await res.json();
    if (!this.shapes.length) return;

    this.resize();
    window.addEventListener('resize', () => this.resize());

    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouse.x = e.clientX - rect.left;
      this.mouse.y = e.clientY - rect.top;
      this.mouse.inside = true;
      if (this.coordEl) {
        const cx = String(Math.max(0, Math.round(this.mouse.x))).padStart(4, '0');
        const cy = String(Math.max(0, Math.round(this.mouse.y))).padStart(4, '0');
        this.coordEl.textContent = `X:${cx} Y:${cy}`;
      }
    });
    this.canvas.addEventListener('mouseleave', () => {
      this.mouse.inside = false;
      if (this.coordEl) this.coordEl.textContent = 'X:0000 Y:0000';
    });
    this.canvas.addEventListener('click', () => {
      clearInterval(this.autoTimer);
      this.nextShape();
      this.autoTimer = setInterval(() => this.nextShape(), 4500);
    });

    this.setShape(0, true);
    this.autoTimer = setInterval(() => this.nextShape(), 4500);
    requestAnimationFrame((t) => this.loop(t));
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.w = Math.max(320, rect.width);
    this.h = Math.max(220, rect.height);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    if (this.shapes.length) {
      this.currNodes = this.buildNodes(this.shapes[this.activeIdx]);
    }
  }

  buildNodes(shape) {
    const scale = Math.min(this.w * 0.36, this.h * 0.36);
    const cx = this.w * 0.5;
    const cy = this.h * 0.53;
    return shape.points.map((pt, i) => {
      const h = ((i * 2654435761) >>> 0) % 1000 / 1000;
      return {
        x: cx + pt[0] * scale,
        y: cy + pt[1] * scale,
        ox: 0,
        oy: 0,
        glyph: ASCII_GLYPHS[i & 3],
        order: h,
        band: ((pt[1] * 14) | 0),
        seed: (i * 73856093) >>> 0,
      };
    });
  }

  setShape(idx, initial = false) {
    const prevShape = this.shapes[this.activeIdx];
    this.prevColor = prevShape ? prevShape.color : '#ffffff';
    this.prevNodes = initial ? [] : this.currNodes;

    this.activeIdx = idx;
    const shape = this.shapes[idx];
    this.currNodes = this.buildNodes(shape);
    this.transStart = performance.now() - (initial ? 350 : 0);

    if (this.labelEl) {
      const code = String(idx + 1).padStart(2, '0');
      scrambleText(this.labelEl, `${code} // ${shape.label}`, 300);
    }
  }

  nextShape() {
    if (!this.shapes.length) return;
    this.setShape((this.activeIdx + 1) % this.shapes.length);
  }

  loop(now) {
    const ctx = this.ctx;
    const shape = this.shapes[this.activeIdx];
    const color = shape ? shape.color : '#46dcff';
    const elapsed = now - this.transStart;
    const progress = Math.min(1, elapsed / this.transDur);

    ctx.fillStyle = '#12141a';
    ctx.fillRect(0, 0, this.w, this.h);

    ctx.font = 'bold 10px KodeMono, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const tick = (now / 65) | 0;

    // 1. Dissolve-out previous logo with crisp horizontal glitch slice (no bounce)
    if (progress < 0.55 && this.prevNodes.length) {
      const outP = progress / 0.55;
      const glitchPhase = progress < 0.28;
      ctx.fillStyle = this.prevColor;
      ctx.shadowColor = this.prevColor;
      ctx.shadowBlur = 6;

      for (let i = 0; i < this.prevNodes.length; i++) {
        const n = this.prevNodes[i];
        const a = Math.max(0, 1 - (outP - n.order * 0.45) / 0.55);
        if (a <= 0.02) continue;

        let gx = n.x;
        let ch = n.glyph;
        if (glitchPhase && ((n.band + tick) % 5 === 0)) {
          gx += ((n.seed % 2 === 0) ? 1 : -1) * (10 + (n.seed % 16));
          ch = ASCII_GLYPHS[(tick + n.seed) & 3];
        }
        ctx.globalAlpha = a * 0.85;
        ctx.fillText(ch, gx, n.y);
      }
    }

    // 2. Dissolve-in current logo with scanline sweep & crisp digital lock-in
    const inStart = this.prevNodes.length ? 0.22 : 0.0;
    const inP = Math.max(0, Math.min(1, (progress - inStart) / (1 - inStart)));
    const sweepY = this.h * (0.12 + inP * 0.80);

    // Subtle periodic ambient glitch slice every ~3.2s
    const ambientMod = now % 3200;
    const ambientGlitch = ambientMod < 110;

    ctx.shadowColor = color;
    ctx.shadowBlur = 8;

    for (let i = 0; i < this.currNodes.length; i++) {
      const n = this.currNodes[i];
      const localU = Math.max(0, Math.min(1, (inP - n.order * 0.52) / 0.48));
      if (localU <= 0.02) continue;

      let gx = n.x;
      let gy = n.y;
      let ch = localU < 0.85 ? ASCII_GLYPHS[(tick + n.seed) & 3] : n.glyph;
      let isWhiteFlash = false;

      // Crisp horizontal glitch tear during lock-in or ambient pulse
      if (localU < 0.45 && ((n.band + tick) % 4 === 0)) {
        gx += ((n.seed % 2 === 0) ? 1 : -1) * 14 * (1 - localU);
      } else if (ambientGlitch && ((n.band + tick) % 7 === 0)) {
        gx += ((n.seed % 2 === 0) ? 1 : -1) * 8;
        ch = ASCII_GLYPHS[(tick + n.seed) & 3];
      }

      // Smooth radial cursor hover displacement (glides out & back cleanly without bouncing)
      let targetOx = 0;
      let targetOy = 0;
      let hoverStrength = 0;
      if (this.mouse.inside) {
        const dx = n.x - this.mouse.x;
        const dy = n.y - this.mouse.y;
        const d2 = dx * dx + dy * dy;
        const rad = 96;
        if (d2 < rad * rad && d2 > 0.5) {
          const d = Math.sqrt(d2);
          const k = 1 - d / rad;
          const easeK = k * k * (3 - 2 * k);
          targetOx = (dx / d) * easeK * 36;
          targetOy = (dy / d) * easeK * 36;
          hoverStrength = easeK;
        }
      }
      n.ox += (targetOx - n.ox) * 0.16;
      n.oy += (targetOy - n.oy) * 0.16;
      gx += n.ox;
      gy += n.oy;

      if (hoverStrength > 0.22) {
        ch = ASCII_GLYPHS[(tick + n.seed) & 3];
        if (hoverStrength > 0.58) isWhiteFlash = true;
      }

      if (progress < 1 && Math.abs(gy - sweepY) < 16) {
        isWhiteFlash = true;
      }

      ctx.globalAlpha = localU * 0.94;
      ctx.fillStyle = isWhiteFlash ? '#ffffff' : color;
      ctx.fillText(ch, gx, gy);
    }

    // Subtle scanline bar during active morph
    if (progress < 0.98) {
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 0.22 * (1 - progress);
      ctx.fillStyle = color;
      ctx.fillRect(0, sweepY, this.w, 1);
    }

    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
    requestAnimationFrame((t) => this.loop(t));
  }
}

// --- 4. Catalog, Search, Filters & Modal Preview ---
let allItems = [];
let filteredItems = [];
let currentFilter = 'all';
let searchQuery = '';
let modalIndex = -1;

const gridEl = document.getElementById('wallpaperGrid');
const emptyEl = document.getElementById('emptyState');
const statusEl = document.getElementById('resultsStatus');
const searchInput = document.getElementById('searchInput');
const clearBtn = document.getElementById('clearSearchBtn');
const kbdHint = document.getElementById('kbdHint');

const modalEl = document.getElementById('previewModal');
const modalVideo = document.getElementById('modalVideo');
const modalTitle = document.getElementById('modalTitle');
const modalBadge = document.getElementById('modalBrandBadge');
const modalRes = document.getElementById('modalRes');
const modalFps = document.getElementById('modalFps');
const modalSize = document.getElementById('modalSize');
const modalStyle = document.getElementById('modalStyle');
const modalDownloadBtn = document.getElementById('modalDownloadBtn');
const laptopShell = document.getElementById('laptopShell');
const modeTheaterBtn = document.getElementById('modeTheaterBtn');
const modeLaptopBtn = document.getElementById('modeLaptopBtn');

function matchesFilter(item) {
  if (currentFilter.startsWith('cat:')) {
    if (item.category !== currentFilter.slice(4)) return false;
  }

  if (searchQuery.trim()) {
    const q = searchQuery.trim().toLowerCase();
    const hay = `${item.title} ${item.brand} ${item.category} ${item.colorGroup} ${item.tags} ${item.filename}`.toLowerCase();
    return q.split(/\s+/).every((tok) => hay.includes(tok));
  }
  return true;
}

function renderGrid() {
  filteredItems = allItems.filter(matchesFilter);
  gridEl.innerHTML = '';

  statusEl.textContent = `${String(filteredItems.length).padStart(2, '0')} / ${String(allItems.length).padStart(2, '0')}`;

  if (!filteredItems.length) {
    emptyEl.hidden = false;
    return;
  }
  emptyEl.hidden = true;

  filteredItems.forEach((item, idx) => {
    const card = document.createElement('article');
    card.className = 'card';
    const num = String(idx + 1).padStart(2, '0');

    card.innerHTML = `
      <div class="card-media" data-open="${idx}">
        <img class="card-poster" src="${item.posterUrl}" alt="${item.title}" loading="lazy" />
        <video class="card-video" muted loop playsinline preload="none"></video>
        <span class="card-index">${num} // ${item.brand.toUpperCase()}</span>
      </div>
      <div class="card-body">
        <div class="card-head">
          <div>
            <h3 class="card-title">${item.title}</h3>
            <p class="card-sub">${item.width}x${item.height} · ${item.fps}FPS</p>
          </div>
          <span class="card-size">${item.sizeLabel}</span>
        </div>
        <div class="card-actions">
          <button type="button" class="card-btn preview" data-open="${idx}">PREVIEW</button>
          <a class="card-btn download" href="${item.downloadUrl}" download="${item.filename}">DOWNLOAD ↓</a>
        </div>
      </div>
    `;

    const vidEl = card.querySelector('.card-video');
    let hovering = false;

    card.addEventListener('mouseenter', () => {
      hovering = true;
      if (!vidEl.src) {
        vidEl.src = item.videoUrl;
      }
      vidEl.play().then(() => {
        if (hovering) card.classList.add('playing');
      }).catch(() => {});
    });

    card.addEventListener('mouseleave', () => {
      hovering = false;
      card.classList.remove('playing');
      vidEl.pause();
    });

    card.querySelectorAll('[data-open]').forEach((btn) => {
      btn.addEventListener('click', () => openModal(idx));
    });

    gridEl.appendChild(card);
  });
}

function openModal(idx) {
  if (idx < 0 || idx >= filteredItems.length) return;
  modalIndex = idx;
  const item = filteredItems[idx];

  modalTitle.textContent = item.title;
  modalBadge.textContent = item.brand.toUpperCase();
  modalRes.textContent = `${item.width}x${item.height}`;
  modalFps.textContent = `${item.fps}`;
  modalSize.textContent = item.sizeLabel;
  modalStyle.textContent = item.style.toUpperCase();
  modalDownloadBtn.href = item.downloadUrl;
  modalDownloadBtn.setAttribute('download', item.filename);

  modalVideo.poster = item.posterUrl;
  modalVideo.src = item.videoUrl;
  modalVideo.load();
  modalVideo.play().catch(() => {});

  modalEl.hidden = false;
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  modalEl.hidden = true;
  modalVideo.pause();
  modalVideo.removeAttribute('src');
  modalVideo.load();
  document.body.style.overflow = '';
}

function stepModal(delta) {
  if (!filteredItems.length) return;
  openModal((modalIndex + delta + filteredItems.length) % filteredItems.length);
}

async function init() {
  initScrambleTriggers();

  const bgField = new BgAsciiField(document.getElementById('bgAsciiCanvas'));
  bgField.init();

  const heroStage = new HeroAsciiStage(
    document.getElementById('heroCanvas'),
    document.getElementById('heroActiveLabel'),
    document.getElementById('heroCoord')
  );
  heroStage.init();

  const res = await fetch('/catalog.json');
  allItems = await res.json();
  document.getElementById('countAll').textContent = allItems.length;
  document.getElementById('navCountPill').textContent = `${allItems.length} FILES`;

  renderGrid();

  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value;
    clearBtn.hidden = !searchQuery;
    kbdHint.hidden = !!searchQuery;
    renderGrid();
  });

  clearBtn.addEventListener('click', () => {
    searchInput.value = '';
    searchQuery = '';
    clearBtn.hidden = true;
    kbdHint.hidden = false;
    searchInput.focus();
    renderGrid();
  });

  document.getElementById('resetFiltersBtn').addEventListener('click', () => {
    searchInput.value = '';
    searchQuery = '';
    clearBtn.hidden = true;
    kbdHint.hidden = false;
    currentFilter = 'all';
    document.querySelectorAll('.filter-pill').forEach((p) => p.classList.toggle('active', p.dataset.filter === 'all'));
    renderGrid();
  });

  document.querySelectorAll('.filter-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      currentFilter = pill.dataset.filter;
      document.querySelectorAll('.filter-pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      renderGrid();
    });
  });

  document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
  document.getElementById('modalPrevBtn').addEventListener('click', () => stepModal(-1));
  document.getElementById('modalNextBtn').addEventListener('click', () => stepModal(1));
  modalEl.addEventListener('click', (e) => {
    if (e.target === modalEl) closeModal();
  });

  modeTheaterBtn.addEventListener('click', () => {
    laptopShell.classList.remove('laptop-mode');
    modeTheaterBtn.classList.add('active');
    modeLaptopBtn.classList.remove('active');
  });

  modeLaptopBtn.addEventListener('click', () => {
    laptopShell.classList.add('laptop-mode');
    modeLaptopBtn.classList.add('active');
    modeTheaterBtn.classList.remove('active');
  });

  window.addEventListener('keydown', (e) => {
    if (!modalEl.hidden) {
      if (e.key === 'Escape') closeModal();
      else if (e.key === 'ArrowLeft') stepModal(-1);
      else if (e.key === 'ArrowRight') stepModal(1);
      return;
    }
    if (e.key === '/' && document.activeElement !== searchInput) {
      e.preventDefault();
      searchInput.focus();
    }
  });
}

init();
