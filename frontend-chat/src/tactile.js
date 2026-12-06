/**
 * Clicks you can hear and feel on the landing page: a short synthesised tick when a button goes down and a softer
 * one when it comes back up, plus a tiny vibration on phones that support it. No audio files; the sound is made
 * with Web Audio on the first press (browsers only allow sound after a gesture). Quiet, and off with reduced motion.
 */
const PRESSABLE = 'button, a.land-btn, a.wl-btn, .wl-chip, .lp-tab, [role="tab"], .land-links a';

let ctx = null;
let noise = null;

function audio() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  // A short burst of noise, reused for every click.
  noise = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.03), ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
  return ctx;
}

/** One click: a filtered noise snap plus a short pitched knock. down is the firmer, lower press. */
function tick(down) {
  const ac = audio();
  if (!ac) return;
  if (ac.state === 'suspended') ac.resume();
  const t = ac.currentTime;
  const out = ac.createGain();
  out.gain.value = down ? 0.16 : 0.09;
  out.connect(ac.destination);

  const src = ac.createBufferSource();
  src.buffer = noise;
  const bp = ac.createBiquadFilter();
  bp.type = 'bandpass'; bp.frequency.value = down ? 2600 : 4200; bp.Q.value = 1.4;
  src.connect(bp).connect(out);
  src.start(t);

  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(down ? 420 : 760, t);
  osc.frequency.exponentialRampToValueAtTime(down ? 180 : 420, t + 0.04);
  g.gain.setValueAtTime(down ? 0.5 : 0.25, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  osc.connect(g).connect(out);
  osc.start(t); osc.stop(t + 0.06);
}

/** Listens on the whole document (dialogs are portalled outside the page). Returns a function that stops it. */
export function installTactile() {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return () => {};
  let held = null;
  const down = e => {
    if (e.button > 0) return;
    const el = e.target.closest?.(PRESSABLE);
    if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    held = el;
    tick(true);
    navigator.vibrate?.(8);
  };
  const up = () => { if (held) { held = null; tick(false); } };
  const key = e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat && e.target.closest?.(PRESSABLE)) tick(true); };
  document.addEventListener('pointerdown', down, true);
  document.addEventListener('pointerup', up, true);
  document.addEventListener('pointercancel', up, true);
  document.addEventListener('keydown', key, true);
  return () => {
    document.removeEventListener('pointerdown', down, true);
    document.removeEventListener('pointerup', up, true);
    document.removeEventListener('pointercancel', up, true);
    document.removeEventListener('keydown', key, true);
  };
}
