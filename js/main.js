/**
 * Lucas Bachega — portfólio
 * Progressive enhancement only: every section is readable without this file.
 * No dependencies, no build step.
 */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const motionOK = () => !reducedMotion.matches;
const root = document.documentElement;

/** rAF-throttled listener: runs `fn` at most once per frame. */
function onFrame(fn) {
  let queued = false;
  return () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; fn(); });
  };
}

function safeStorage(action, key, value) {
  try {
    return action === 'get' ? localStorage.getItem(key) : localStorage.setItem(key, value);
  } catch { return null; }
}

/* ───────────────────────── Theme ───────────────────────── */
function initTheme() {
  const btn = $('[data-theme-toggle]');
  const metas = $$('meta[name="theme-color"]');
  const lightQuery = matchMedia('(prefers-color-scheme: light)');

  const sync = () => {
    const dark = root.dataset.theme === 'dark';
    btn?.setAttribute('aria-label', dark ? 'Ativar tema claro' : 'Ativar tema escuro');
    if (safeStorage('get', 'theme')) {
      const bg = getComputedStyle(root).getPropertyValue('--bg').trim();
      metas.forEach((m) => m.setAttribute('content', bg));
    }
    document.dispatchEvent(new CustomEvent('themechange'));
  };
  const apply = (theme, persist) => {
    root.dataset.theme = theme;
    if (persist) safeStorage('set', 'theme', theme);
    sync();
  };

  btn?.addEventListener('click', () => apply(root.dataset.theme === 'dark' ? 'light' : 'dark', true));
  // Follow the OS only while the visitor hasn't picked a theme themselves.
  lightQuery.addEventListener('change', (e) => {
    if (!safeStorage('get', 'theme')) apply(e.matches ? 'light' : 'dark', false);
  });
  sync();
}

/* ───────────────────────── Header ───────────────────────── */
function initHeader() {
  const header = $('[data-header]');
  const progress = $('[data-progress]');
  if (!header) return;
  let lastY = scrollY;

  const update = () => {
    const y = scrollY;
    const max = root.scrollHeight - innerHeight;
    header.classList.toggle('is-scrolled', y > 40);
    const locked = root.classList.contains('menu-open') || $('dialog[open]');
    if (!locked) {
      if (y > 520 && y > lastY + 4) header.classList.add('is-hidden');
      else if (y < lastY - 4 || y <= 520) header.classList.remove('is-hidden');
    }
    progress?.style.setProperty('--progress', max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
    lastY = y;
  };

  addEventListener('scroll', onFrame(update), { passive: true });
  header.addEventListener('focusin', () => header.classList.remove('is-hidden'));
  update();
}

/* Highlights the nav link of the section in view. */
function initActiveNav() {
  const links = new Map($$('.nav__link').map((a) => [a.getAttribute('href').slice(1), a]));
  const sections = [...links.keys()].map((id) => document.getElementById(id)).filter(Boolean);
  if (!sections.length) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      const link = links.get(e.target.id);
      if (e.isIntersecting) {
        links.forEach((a) => a.removeAttribute('aria-current'));
        link?.setAttribute('aria-current', 'true');
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((s) => io.observe(s));
}

/* ───────────────────────── Mobile menu ───────────────────────── */
function initMenu() {
  const btn = $('[data-menu-toggle]');
  const menu = $('[data-menu]');
  if (!btn || !menu) return;
  const outside = [$('main'), $('footer')].filter(Boolean);

  const set = (open, { restoreFocus = false } = {}) => {
    menu.hidden = !open;
    root.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    outside.forEach((el) => { el.inert = open; });
    if (open) $('a', menu)?.focus();
    else if (restoreFocus) btn.focus();
  };

  btn.addEventListener('click', () => set(menu.hidden));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) set(false, { restoreFocus: true }); });
  matchMedia('(min-width: 960px)').addEventListener('change', (e) => { if (e.matches) set(false); });
}

/* ───────────────────────── Reveal on scroll ───────────────────────── */
function initReveal() {
  window.__revealReady = true;
  if (!root.classList.contains('reveal-on')) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.01 });
  $$('[data-reveal]').forEach((el) => io.observe(el));
  // Never leave content hidden if motion gets switched off mid-visit.
  reducedMotion.addEventListener('change', () => $$('[data-reveal]').forEach((el) => el.classList.add('is-in')));
}

/* ───────────────────────── Project stages (tabs + screenshot rotation) ───────────────────────── */
function initStages() {
  $$('[data-stage]').forEach((stage) => {
    const tabs = $$('[role="tab"]', stage);
    const panels = $$('[role="tabpanel"]', stage);
    const activePanel = () => panels.find((p) => !p.hidden);
    let timer = null;
    let visible = false;
    let paused = false;

    const showShot = (panel, index) => {
      if (!panel) return;
      const shots = $$('.browser__shot', panel);
      if (shots.length < 2) return;
      const dots = $$('.dot', panel);
      const k = (index + shots.length) % shots.length;
      shots.forEach((s, j) => s.classList.toggle('is-active', j === k));
      dots.forEach((d, j) => d.setAttribute('aria-pressed', String(j === k)));
      const label = $('[data-shot-label]', panel);
      if (label) label.textContent = dots[k].getAttribute('aria-label').replace(/^Mostrar tela: /, '');
      panel.dataset.shot = String(k);
    };

    const select = (i, focus = false) => {
      tabs.forEach((t, k) => {
        const on = k === i;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        panels[k].hidden = !on;
      });
      if (focus) tabs[i].focus();
      showShot(activePanel(), 0);
      restart();
    };

    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(i));
      tab.addEventListener('keydown', (e) => {
        const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (next === undefined) return;
        e.preventDefault();
        select((next + tabs.length) % tabs.length, true);
      });
    });

    stage.addEventListener('click', (e) => {
      const dot = e.target.closest('.dot');
      if (!dot) return;
      showShot(dot.closest('[role="tabpanel"]'), Number(dot.dataset.shot));
      restart();
    });

    function restart() {
      clearInterval(timer);
      timer = null;
      if (visible && !paused && motionOK() && !document.hidden) {
        timer = setInterval(() => {
          const p = activePanel();
          showShot(p, Number(p?.dataset.shot || 0) + 1);
        }, 4500);
      }
    }

    new IntersectionObserver(([e]) => { visible = e.isIntersecting; restart(); }, { threshold: 0.35 }).observe(stage);
    const pause = (v) => () => { paused = v; restart(); };
    stage.addEventListener('pointerenter', pause(true));
    stage.addEventListener('pointerleave', pause(false));
    stage.addEventListener('focusin', pause(true));
    stage.addEventListener('focusout', pause(false));
    document.addEventListener('visibilitychange', restart);
    reducedMotion.addEventListener('change', restart);
  });
}

/* Subtle parallax on the screenshots, only for stages in view. */
function initParallax() {
  const els = $$('[data-parallax]');
  if (!els.length) return;
  const visible = new Set();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
    update();
  });
  els.forEach((el) => io.observe(el));

  function update() {
    const h = innerHeight;
    visible.forEach((el) => {
      if (!motionOK()) { el.style.translate = ''; return; }
      const b = el.parentElement.getBoundingClientRect();
      const k = parseFloat(el.dataset.parallax) || 0;
      el.style.translate = `0 ${((b.top + b.height / 2 - h / 2) * k).toFixed(1)}px`;
    });
  }
  addEventListener('scroll', onFrame(update), { passive: true });
}

/* ───────────────────────── Dialogs ───────────────────────── */
function initDialogs() {
  document.addEventListener('click', (e) => {
    const opener = e.target.closest('[data-open]');
    if (!opener) return;
    const dialog = document.getElementById(opener.dataset.open);
    if (!dialog || typeof dialog.showModal !== 'function') return;
    dialog.showModal();
    const body = $('.dialog__body', dialog);
    if (body) body.scrollTop = 0;
  });

  $$('dialog.dialog').forEach((dialog) => {
    dialog.addEventListener('click', (e) => {
      // A click on the <dialog> itself is a click on the backdrop.
      if (e.target === dialog || e.target.closest('[data-close]')) dialog.close();
    });
  });
}

/* ───────────────────────── Copy e-mail + toast ───────────────────────── */
function initCopy() {
  const toast = $('[data-toast]');
  let hideTimer;
  const announce = (msg) => {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('is-visible');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => toast.classList.remove('is-visible'), 2400);
  };

  $$('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const value = btn.dataset.copy;
      try {
        await navigator.clipboard.writeText(value);
        btn.classList.add('is-copied');
        announce('E-mail copiado');
        setTimeout(() => btn.classList.remove('is-copied'), 2400);
      } catch {
        location.href = `mailto:${value}`;
      }
    });
  });
}

/* ───────────────────────── Hero photo tilt (mouse only) ───────────────────────── */
function initTilt() {
  const el = $('[data-tilt]');
  if (!el || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  el.addEventListener('pointermove', (e) => {
    if (!motionOK()) return;
    const b = el.getBoundingClientRect();
    const x = (e.clientX - b.left) / b.width - 0.5;
    const y = (e.clientY - b.top) / b.height - 0.5;
    el.style.transform = `perspective(900px) rotateY(${(x * 10).toFixed(2)}deg) rotateX(${(-y * 10).toFixed(2)}deg)`;
  });
  el.addEventListener('pointerleave', () => { el.style.transform = ''; });
}

/* ───────────────────────── Stack graph ───────────────────────── */
function initGraph() {
  const graph = $('[data-graph]');
  const dataEl = $('#stack-data');
  const info = $('[data-stack-info]');
  if (!graph || !dataEl || !info) return;

  const { T, USES, EDGES, LEVEL } = JSON.parse(dataEl.textContent);
  const ids = Object.keys(T);
  const NB = Object.fromEntries(ids.map((id) => [id, new Set()]));
  EDGES.forEach(([a, b]) => { NB[a].add(b); NB[b].add(a); });

  const items = new Map($$('.node-item', graph).map((li) => [li.dataset.id, li]));
  const buttons = new Map($$('.node', graph).map((b) => [b.dataset.id, b]));
  const canvas = $('.graph__edges', graph);
  const ctx = canvas.getContext('2d');

  let sel = $('.node[aria-pressed="true"]', graph)?.dataset.id || ids[0];
  let hover = null;
  let W = 0;
  let H = 0;
  let sim = null;
  let drag = null;
  let raf = 0;
  let visible = false;
  let colors = { accent: '#4285F4', text: '#e9e9ed' };

  graph.classList.add('is-live');

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const logo = (id) => `<svg class="logo" aria-hidden="true" focusable="false"><use href="#si-${T[id][1]}"/></svg>`;
  const scale = () => Math.max(0.52, Math.min(1, W / 860));
  const diameter = (id) => Math.round((40 + T[id][2] * 14) * scale());

  const readColors = () => {
    const cs = getComputedStyle(graph);
    colors = { accent: cs.getPropertyValue('--accent').trim() || colors.accent, text: cs.getPropertyValue('--text').trim() || colors.text };
  };

  function measure() {
    const w = graph.clientWidth;
    const h = graph.clientHeight;
    const changed = Math.abs(w - W) > 4 || Math.abs(h - H) > 4;
    W = w; H = h;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ids.forEach((id) => items.get(id)?.style.setProperty('--d', `${diameter(id)}px`));
    return changed;
  }

  function layout(reset) {
    const old = sim ? Object.fromEntries(sim.map((n) => [n.id, n])) : {};
    sim = ids.map((id, i) => {
      const a = i * 2.399;
      const rad = 40 + 9 * Math.sqrt(i) * 3.2;
      const o = !reset && old[id];
      return {
        id, r: diameter(id) / 2, vx: 0, vy: 0,
        x: o ? Math.min(W - 40, o.x) : W / 2 + Math.cos(a) * rad * (W / H),
        y: o ? Math.min(H - 40, o.y) : H / 2 + Math.sin(a) * rad,
      };
    });
    for (let k = 0; k < 420; k++) tick(1);
    apply();
  }

  function tick(alpha) {
    const map = Object.fromEntries(sim.map((n) => [n.id, n]));
    for (const n of sim) {
      n.vx += (W / 2 - n.x) * 0.0035 * alpha;
      n.vy += (H / 2 - n.y) * 0.006 * alpha;
    }
    for (let i = 0; i < sim.length; i++) {
      for (let j = i + 1; j < sim.length; j++) {
        const a = sim[i]; const b = sim[j];
        let dx = b.x - a.x; let dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.01;
        const f = (-260 * alpha / (d * d)) * (a.r + b.r) * 0.05;
        dx /= d; dy /= d;
        a.vx += dx * f; a.vy += dy * f; b.vx -= dx * f; b.vy -= dy * f;
        const min = a.r + b.r + 18;
        if (d < min) {
          const p = (min - d) / 2;
          a.x -= dx * p; a.y -= dy * p; b.x += dx * p; b.y += dy * p;
        }
      }
    }
    for (const [ia, ib] of EDGES) {
      const a = map[ia]; const b = map[ib];
      const dx = b.x - a.x; const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 0.01;
      const f = (d - (a.r + b.r + 34)) * 0.012 * alpha;
      a.vx += (dx / d) * f; a.vy += (dy / d) * f; b.vx -= (dx / d) * f; b.vy -= (dy / d) * f;
    }
    for (const n of sim) {
      if (drag && drag.id === n.id) { n.x = drag.x; n.y = drag.y; n.vx = 0; n.vy = 0; continue; }
      n.vx *= 0.78; n.vy *= 0.78;
      n.x += n.vx; n.y += n.vy;
      // On narrow screens keep room for the label, which is wider than small bubbles.
      const padX = W < 560 ? Math.max(n.r + 6, 42) : n.r + 6;
      n.x = Math.max(padX, Math.min(W - padX, n.x));
      n.y = Math.max(n.r + 6, Math.min(H - n.r - 28, n.y));
    }
  }

  function apply() {
    sim.forEach((n) => {
      const li = items.get(n.id);
      if (li) li.style.transform = `translate3d(${(n.x - n.r).toFixed(1)}px, ${(n.y - n.r).toFixed(1)}px, 0)`;
    });
    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const map = Object.fromEntries(sim.map((n) => [n.id, n]));
    const act = hover || sel;
    for (const [a, b] of EDGES) {
      const A = map[a]; const B = map[b];
      const on = a === act || b === act;
      ctx.beginPath();
      ctx.moveTo(A.x, A.y);
      ctx.lineTo(B.x, B.y);
      ctx.strokeStyle = on ? colors.accent : colors.text;
      ctx.globalAlpha = on ? 0.85 : 0.1;
      ctx.lineWidth = on ? 1.8 : 1;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function loop(t) {
    raf = 0;
    if (!visible && !drag) return;
    if (motionOK()) {
      sim.forEach((n, i) => {
        if (drag && drag.id === n.id) return;
        n.vx += Math.sin(t * 0.0006 + i * 1.7) * 0.03;
        n.vy += Math.cos(t * 0.0005 + i * 2.3) * 0.03;
      });
      tick(drag ? 0.6 : 0.12);
      apply();
      raf = requestAnimationFrame(loop);
    } else if (drag) {
      tick(0.6);
      apply();
      raf = requestAnimationFrame(loop);
    }
  }
  const start = () => { if (!raf) raf = requestAnimationFrame(loop); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };

  function highlight() {
    const act = hover || sel;
    graph.classList.toggle('has-focus', Boolean(act));
    items.forEach((li, id) => {
      li.classList.toggle('is-active', id === act);
      li.classList.toggle('is-near', NB[act]?.has(id) ?? false);
    });
    if (!raf) draw();
  }

  function renderInfo(id) {
    const [name, , lvl] = T[id];
    const near = [...NB[id]].sort((a, b) => T[b][2] - T[a][2]);
    const uses = USES[id] || [];
    const bars = [1, 2, 3, 4, 5].map((k) => `<span class="${k <= lvl ? 'on' : ''}"></span>`).join('');
    info.innerHTML = `
      <div class="stack-info__head"><span class="stack-info__logo">${logo(id)}</span><div>
        <p class="stack-info__name">${esc(name)}</p><p class="stack-info__level">${esc(LEVEL[lvl])}</p></div></div>
      <div class="level-bars" role="img" aria-label="Nível ${lvl} de 5">${bars}</div>
      ${uses.length ? `<div class="stack-info__group"><p class="label">Onde usei</p><ul class="chips" role="list">${uses.map((u) => `<li class="chip chip--accent">${esc(u)}</li>`).join('')}</ul></div>` : ''}
      <div class="stack-info__group"><p class="label">Conecta com</p><ul class="chips" role="list">${near.map((n) => `<li><button type="button" class="chip chip--btn" data-pick="${n}">${logo(n)}${esc(T[n][0])}</button></li>`).join('')}</ul></div>`;
  }

  function select(id) {
    if (!T[id] || id === sel) { highlight(); return; }
    sel = id;
    buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === id)));
    renderInfo(id);
    highlight();
  }

  // Interaction
  graph.addEventListener('pointerdown', (e) => {
    const btn = e.target.closest('.node');
    if (!btn) return;
    const b = graph.getBoundingClientRect();
    drag = { id: btn.dataset.id, x: e.clientX - b.left, y: e.clientY - b.top, pointer: e.pointerId };
    btn.setPointerCapture?.(e.pointerId);
    graph.classList.add('is-dragging');
    select(btn.dataset.id);
    start();
  });
  graph.addEventListener('pointermove', (e) => {
    if (drag && e.pointerId === drag.pointer) {
      const b = graph.getBoundingClientRect();
      drag.x = Math.max(0, Math.min(W, e.clientX - b.left));
      drag.y = Math.max(0, Math.min(H, e.clientY - b.top));
      return;
    }
    if (e.pointerType !== 'mouse') return;
    const btn = e.target.closest('.node');
    const id = btn?.dataset.id || null;
    if (id !== hover) {
      hover = id;
      if (id) select(id);
      highlight();
    }
  });
  const endDrag = () => { drag = null; graph.classList.remove('is-dragging'); };
  graph.addEventListener('pointerup', endDrag);
  graph.addEventListener('pointercancel', endDrag);
  graph.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && hover) { hover = null; highlight(); } });
  graph.addEventListener('click', (e) => { const btn = e.target.closest('.node'); if (btn) select(btn.dataset.id); });
  graph.addEventListener('focusin', (e) => { const btn = e.target.closest('.node'); if (btn) select(btn.dataset.id); });

  info.addEventListener('click', (e) => {
    const pick = e.target.closest('[data-pick]');
    if (!pick) return;
    select(pick.dataset.pick);
    // Keep keyboard focus inside the panel after it re-renders.
    info.setAttribute('tabindex', '-1');
    info.focus({ preventScroll: true });
  });

  // Lifecycle
  readColors();
  measure();
  layout(true);
  highlight();

  new ResizeObserver(() => { if (measure()) layout(false); }).observe(graph);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); else stop(); }).observe(graph);
  document.addEventListener('themechange', () => { readColors(); draw(); });
  reducedMotion.addEventListener('change', () => { stop(); if (visible) start(); });
}

/* ───────────────────────── Boot ───────────────────────── */
function boot() {
  const yearEl = $('[data-year]');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  [initTheme, initHeader, initActiveNav, initMenu, initReveal, initStages, initParallax, initDialogs, initCopy, initTilt, initGraph]
    .forEach((init) => {
      try { init(); } catch (err) { console.error(`[portfolio] ${init.name} failed`, err); }
    });
}

boot();
