// @module key=touch order=63
// Multi-touch controls for phones and tablets: floating/fixed left stick, right-side camera drag,
// ergonomic combat button arc (ATK, HVY, GUARD, ROLL, RUN, COCOA, LOCK, USE, PAUSE), and cutscene skip.
import { layer, el, css } from './ui.js';
import { settings } from '../settings.js';

css('touch', `
.tc { position: absolute; inset: 0; pointer-events: none; user-select: none; -webkit-user-select: none; touch-action: none;
  opacity: 0; visibility: hidden; transition: opacity .22s ease, visibility 0s .22s;
  --ts: 1; --ta: 0.85; }
.tc.on { opacity: var(--ta); visibility: visible; transition: opacity .22s ease; }

/* Left movement pad + dynamic virtual joystick */
.tc-move { position: absolute; left: 0; bottom: 0; width: 40vw; height: 64vh; pointer-events: auto; touch-action: none; }
.tc-stick { position: absolute; width: calc(118px * var(--ts)); height: calc(118px * var(--ts));
  margin: calc(-59px * var(--ts)) 0 0 calc(-59px * var(--ts)); left: 112px; bottom: 48px;
  border-radius: 50%; border: 1.5px solid rgba(226, 182, 90, 0.34);
  background: radial-gradient(circle, rgba(10, 14, 24, 0.38) 0%, rgba(6, 9, 16, 0.62) 100%);
  box-shadow: 0 0 18px rgba(0, 0, 0, 0.45), inset 0 0 14px rgba(226, 182, 90, 0.08);
  transition: opacity .15s; pointer-events: none; }
.tc-stick.active { border-color: rgba(255, 217, 160, 0.72); box-shadow: 0 0 22px rgba(226, 182, 90, 0.25), inset 0 0 16px rgba(226, 182, 90, 0.16); }
.tc-knob { position: absolute; left: 50%; top: 50%; width: calc(48px * var(--ts)); height: calc(48px * var(--ts));
  margin: calc(-24px * var(--ts)) 0 0 calc(-24px * var(--ts)); border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, #ffe9c0, #c8923e 72%, #6d4a1a 100%);
  border: 1.5px solid rgba(255, 240, 210, 0.75);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.6); will-change: transform; }

/* Right-half camera look zone */
.tc-look { position: absolute; left: 40vw; right: 0; top: 0; bottom: 0; pointer-events: auto; touch-action: none; }

/* Generic tactile button */
.tc-btn { position: absolute; pointer-events: auto; touch-action: none; border-radius: 50%;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
  background: radial-gradient(circle at 35% 30%, rgba(28, 34, 48, 0.78), rgba(7, 10, 18, 0.88));
  border: 1.5px solid rgba(226, 182, 90, 0.45); color: #efe3c6;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 236, 196, 0.14);
  font-family: var(--font-caps, Georgia, serif); letter-spacing: .05em;
  transform: scale(1); transition: transform .07s ease, border-color .1s, background .1s, box-shadow .1s; }
.tc-btn svg { width: 42%; height: 42%; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; pointer-events: none; }
.tc-btn span { font-size: calc(10px * var(--ts)); line-height: 1; opacity: .92; pointer-events: none; text-shadow: 0 1px 3px #000; }
.tc-btn.down { transform: scale(0.91); border-color: #ffe3a0; color: #fff6dc;
  background: radial-gradient(circle at 50% 45%, rgba(200, 146, 62, 0.52), rgba(24, 18, 12, 0.92));
  box-shadow: 0 0 18px rgba(255, 180, 90, 0.48), inset 0 0 10px rgba(255, 217, 160, 0.25); }
.tc-btn.lit { border-color: #ffd27a; color: #ffe3a0; box-shadow: 0 0 14px rgba(255, 180, 90, 0.42); }
.tc-btn.dim { opacity: 0.42; }
.tc-btn.pulse { border-color: #ffd9a0; color: #fff0cf; animation: tc-pulse 1.3s ease-in-out infinite; }
@keyframes tc-pulse { 0%, 100% { box-shadow: 0 0 10px rgba(255, 196, 96, 0.35); } 50% { box-shadow: 0 0 22px rgba(255, 196, 96, 0.8); } }

/* Right-hand thumb arc sizing & layout */
.tc-atk   { width: calc(74px * var(--ts)); height: calc(74px * var(--ts)); right: calc(28px * var(--ts));  bottom: calc(34px * var(--ts)); border-width: 2px; border-color: rgba(236, 190, 108, 0.65); }
.tc-atk span { font-size: calc(11.5px * var(--ts)); }
.tc-grd   { width: calc(64px * var(--ts)); height: calc(64px * var(--ts)); right: calc(116px * var(--ts)); bottom: calc(28px * var(--ts)); }
.tc-roll  { width: calc(60px * var(--ts)); height: calc(60px * var(--ts)); right: calc(108px * var(--ts)); bottom: calc(104px * var(--ts)); }
.tc-hvy   { width: calc(58px * var(--ts)); height: calc(58px * var(--ts)); right: calc(30px * var(--ts));  bottom: calc(122px * var(--ts)); }
.tc-heal  { width: calc(52px * var(--ts)); height: calc(52px * var(--ts)); right: calc(184px * var(--ts)); bottom: calc(76px * var(--ts)); }
.tc-lock  { width: calc(48px * var(--ts)); height: calc(48px * var(--ts)); right: calc(100px * var(--ts)); bottom: calc(176px * var(--ts)); }
.tc-use   { width: calc(48px * var(--ts)); height: calc(48px * var(--ts)); right: calc(28px * var(--ts));  bottom: calc(192px * var(--ts)); }

.tc-badge { position: absolute; right: -3px; top: -3px; min-width: calc(18px * var(--ts)); height: calc(18px * var(--ts));
  padding: 0 4px; border-radius: 99px; background: #140c06; border: 1px solid rgba(226, 182, 90, 0.75);
  color: #ffd9a0; font: 600 calc(10px * var(--ts))/calc(16px * var(--ts)) var(--font-small, sans-serif); text-align: center; pointer-events: none; }

/* Left sprint toggle pill */
.tc-run { width: calc(56px * var(--ts)); height: calc(34px * var(--ts)); border-radius: 99px;
  left: calc(22px * var(--ts)); bottom: calc(198px * var(--ts)); flex-direction: row; gap: 4px; }
.tc-run svg { width: 16px; height: 16px; }

/* Top-right Pause button */
.tc-pause { width: calc(44px * var(--ts)); height: calc(44px * var(--ts)); right: max(14px, env(safe-area-inset-right)); top: max(14px, env(safe-area-inset-top)); z-index: 2; }
.tc-pause svg { width: 46%; height: 46%; }

/* HUD tweaks when touch controls are active so flask never overlaps left stick */
body.touch-ui .hud-flask { left: calc(var(--u) * 44); top: calc(var(--u) * 158); bottom: auto; transform: scale(0.76); transform-origin: top left; }
body.touch-ui .hud-count { left: calc(var(--u) * 136); top: calc(var(--u) * 238); bottom: auto; font-size: calc(var(--u) * 34); }
body.touch-ui .hud-key { display: none; }
body.touch-ui .hud-boss { bottom: calc(var(--u) * 14); }
body.touch-ui .hud-name { bottom: calc(var(--u) * 79); }
body.touch-ui .hud-dmg { bottom: calc(var(--u) * 79); }
body.touch-ui .tut-list { left: calc(var(--u) * 220); top: calc(var(--u) * 196); }
body.touch-ui .tut-hint { left: 50%; top: calc(var(--u) * 118); transform: translateX(-50%); }
`);

const ICONS = {
  atk: '<path d="M5 19L19 5M14 4h6v6M8 12l4 4"/>',
  hvy: '<path d="M4 20L18 6M13 3l8 8M6 14l4 4M11 9l4 4"/>',
  grd: '<path d="M12 3l7 3v5c0 4.8-3 8.5-7 10-4-1.5-7-5.2-7-10V6l7-3z"/>',
  roll: '<path d="M4 15c2-4 6-6 10-6h5m-3-3l3 3-3 3M5 19h10"/>',
  run: '<path d="M13 4l-2 5 4 2-3 8M7 11l3-2M15 9l4 1"/>',
  heal: '<path d="M7 8h8v7a4 4 0 0 1-8 0V8zM15 9h2a2 2 0 0 1 0 4h-2M9 4c0 1.5 1 1.5 1 3M13 4c0 1.5 1 1.5 1 3"/>',
  lock: '<circle cx="12" cy="12" r="5"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/>',
  use: '<path d="M12 4v10M8 10l4 4 4-4M5 18h14"/>',
  pause: '<path d="M9 6v12M15 6v12"/>',
};

export default function create(G) {
  const root = layer('touch', 28);
  root.classList.add('tc');

  const movePad = el('div', 'tc-move', root);
  const stickEl = el('div', 'tc-stick', movePad);
  const knobEl = el('div', 'tc-knob', stickEl);
  const lookPad = el('div', 'tc-look', root);

  const mkBtn = (cls, icon, label) => {
    const b = el('div', `tc-btn ${cls}`, root);
    b.innerHTML = `<svg viewBox="0 0 24 24">${ICONS[icon]}</svg>${label ? `<span>${label}</span>` : ''}`;
    return b;
  };

  const bAtk = mkBtn('tc-atk', 'atk', 'ATK');
  const bHvy = mkBtn('tc-hvy', 'hvy', 'HVY');
  const bGrd = mkBtn('tc-grd', 'grd', 'GUARD');
  const bRoll = mkBtn('tc-roll', 'roll', 'ROLL');
  const bHeal = mkBtn('tc-heal', 'heal', 'COCOA');
  const flaskBadge = el('i', 'tc-badge', bHeal, '4');
  const bLock = mkBtn('tc-lock', 'lock', 'LOCK');
  const bUse = mkBtn('tc-use', 'use', 'USE');
  const bRun = mkBtn('tc-run', 'run', 'RUN');
  const bPause = mkBtn('tc-pause', 'pause', '');

  const isTouchCapable = typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0 || /Android|Mobile|iPhone|iPad/i.test(navigator.userAgent || ''));
  let seenTouch = isTouchCapable;
  let visible = false;
  let sprintToggled = false;
  let stickId = null, stickCx = 0, stickCy = 0;
  let lookId = null, lookPx = 0, lookPy = 0;
  const activeBtns = new Map(); // pointerId -> { el, action, tag }

  const inp = () => G.input;

  function applyPrefs() {
    root.style.setProperty('--ts', settings.get('touchSize') || 1);
    root.style.setProperty('--ta', settings.get('touchOpacity') ?? 0.85);
  }
  applyPrefs();
  settings.on('touchSize', applyPrefs);
  settings.on('touchOpacity', applyPrefs);

  function shouldShow() {
    const mode = settings.get('touchControls') || 'auto';
    if (mode === 'off') return false;
    const fighting = G.state === 'fight';
    if (!fighting || G.paused) return false;
    if (mode === 'on') return true;
    return seenTouch && inp()?.device !== 'pad';
  }

  function resetAll() {
    stickId = null;
    stickEl.classList.remove('active');
    stickEl.style.left = '';
    stickEl.style.bottom = '';
    knobEl.style.transform = '';
    lookId = null;
    sprintToggled = false;
    bRun.classList.remove('lit', 'down');
    for (const rec of activeBtns.values()) rec.el.classList.remove('down');
    activeBtns.clear();
    inp()?.touch?.stop?.();
  }

  function syncVisibility() {
    const want = shouldShow();
    if (want !== visible) {
      visible = want;
      root.classList.toggle('on', want);
      document.body.classList.toggle('touch-ui', want);
      inp()?.touch?.setActive?.(want);
      if (!want) resetAll();
    }
  }

  // Track if a touch happens anywhere so 'auto' turns on immediately on hybrid devices
  addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') { seenTouch = true; syncVisibility(); }
  }, { capture: true, passive: true });
  G.bus.on('device', () => syncVisibility());
  G.bus.on('state', () => syncVisibility());
  G.bus.on('pause', () => syncVisibility());
  settings.on('touchControls', syncVisibility);

  // ---------------- Left Virtual Joystick
  const stickMaxR = () => 52 * (settings.get('touchSize') || 1);
  function updateStick(e) {
    const maxR = stickMaxR();
    let dx = e.clientX - stickCx;
    let dy = e.clientY - stickCy;
    const d = Math.hypot(dx, dy);
    if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
    knobEl.style.transform = `translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0)`;
    const dead = maxR * 0.14;
    if (d < dead) inp()?.touch?.move?.(0, 0);
    else inp()?.touch?.move?.(dx / maxR, -dy / maxR);
  }
  movePad.addEventListener('pointerdown', (e) => {
    if (!visible || stickId !== null) return;
    e.preventDefault(); e.stopPropagation();
    stickId = e.pointerId;
    try { movePad.setPointerCapture(e.pointerId); } catch {}
    const rect = movePad.getBoundingClientRect();
    const padX = Math.max(66, Math.min(rect.width - 66, e.clientX - rect.left));
    const padY = Math.max(66, Math.min(rect.height - 66, rect.bottom - e.clientY));
    stickEl.style.left = padX + 'px';
    stickEl.style.bottom = padY + 'px';
    const sr = stickEl.getBoundingClientRect();
    stickCx = sr.left + sr.width / 2;
    stickCy = sr.top + sr.height / 2;
    stickEl.classList.add('active');
    updateStick(e);
  });
  const endStick = (e) => {
    if (e.pointerId !== stickId) return;
    stickId = null;
    stickEl.classList.remove('active');
    stickEl.style.left = '';
    stickEl.style.bottom = '';
    knobEl.style.transform = '';
    inp()?.touch?.move?.(0, 0);
  };
  movePad.addEventListener('pointermove', (e) => { if (e.pointerId === stickId) { e.preventDefault(); updateStick(e); } });
  movePad.addEventListener('pointerup', endStick);
  movePad.addEventListener('pointercancel', endStick);

  // ---------------- Right Camera Look Pad
  lookPad.addEventListener('pointerdown', (e) => {
    if (!visible || lookId !== null) return;
    e.preventDefault(); e.stopPropagation();
    lookId = e.pointerId;
    lookPx = e.clientX;
    lookPy = e.clientY;
    try { lookPad.setPointerCapture(e.pointerId); } catch {}
  });
  lookPad.addEventListener('pointermove', (e) => {
    if (e.pointerId !== lookId) return;
    e.preventDefault();
    const dx = e.clientX - lookPx;
    const dy = e.clientY - lookPy;
    lookPx = e.clientX;
    lookPy = e.clientY;
    inp()?.touch?.look?.(dx, dy);
  });
  const endLook = (e) => { if (e.pointerId === lookId) lookId = null; };
  lookPad.addEventListener('pointerup', endLook);
  lookPad.addEventListener('pointercancel', endLook);

  // ---------------- Action Buttons
  function bindAction(btn, action, mode = 'hold') {
    const tag = 'touch-' + action;
    btn.addEventListener('pointerdown', (e) => {
      if (!visible) return;
      e.preventDefault(); e.stopPropagation();
      try { btn.setPointerCapture(e.pointerId); } catch {}
      btn.classList.add('down');
      if (mode === 'toggle') {
        sprintToggled = !sprintToggled;
        btn.classList.toggle('lit', sprintToggled);
        if (sprintToggled) inp()?.touch?.press?.(action, tag);
        else inp()?.touch?.release?.(action, tag);
      } else if (mode === 'tap') {
        inp()?.touch?.tap?.(action);
      } else {
        activeBtns.set(e.pointerId, { el: btn, action, tag });
        inp()?.touch?.press?.(action, tag);
      }
    });
    const up = (e) => {
      btn.classList.remove('down');
      const rec = activeBtns.get(e.pointerId);
      if (rec) {
        activeBtns.delete(e.pointerId);
        inp()?.touch?.release?.(rec.action, rec.tag);
      }
    };
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
  }

  bindAction(bAtk, 'attack', 'hold');
  bindAction(bHvy, 'heavy', 'hold');
  bindAction(bGrd, 'guard', 'hold');
  bindAction(bRoll, 'dodge', 'hold');
  bindAction(bHeal, 'heal', 'hold');
  bindAction(bUse, 'interact', 'hold');
  bindAction(bLock, 'lock', 'tap');
  bindAction(bRun, 'sprint', 'toggle');
  bindAction(bPause, 'pause', 'tap');

  return {
    get visible() { return visible; },
    reset: resetAll,
    state() { syncVisibility(); },
    update() {
      if (!visible) return;
      const p = G.player;
      const flasks = p?.flasks ?? 0;
      flaskBadge.textContent = String(flasks);
      bHeal.classList.toggle('dim', flasks <= 0);
      bLock.classList.toggle('lit', !!p?.locked);

      const inSack = !!G.boss?.inSack;
      // Inside the sack you only look and slash free
      bGrd.classList.toggle('dim', inSack);
      bRoll.classList.toggle('dim', inSack);
      bHvy.classList.toggle('dim', inSack);
      bLock.classList.toggle('dim', inSack);

      const canUse = !inSack && !!(G.offering?.can?.() || G.courtesy?.open);
      bUse.classList.toggle('pulse', canUse);
      bUse.classList.toggle('dim', inSack);

      if (sprintToggled && (!p || p.exhausted)) {
        sprintToggled = false;
        bRun.classList.remove('lit');
        inp()?.touch?.release?.('sprint', 'touch-sprint');
      }
    },
  };
}
