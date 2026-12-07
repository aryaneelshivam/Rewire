import React, { useRef } from 'react';

/**
 * Die-cut stickers scattered around the hero: flat, bold little graphics about Rewire, each with a thick white edge
 * and a soft shadow, as if stuck on the page. They pop on one by one, lift when the pointer finds them, and can be
 * dragged around (they stay where they're dropped until the page reloads). Decoration only: hidden from screen
 * readers, and on narrow screens.
 */

function Heart() {
  return (
    <svg viewBox="0 0 100 90" className="stk-svg">
      <path d="M50 86 C14 62 2 42 4 26 6 10 20 2 32 3 41 4 47 9 50 15 53 9 59 4 68 3 80 2 94 10 96 26 98 42 86 62 50 86Z" fill="#ff4d6d" />
      <path d="M41 30 L66 44 L41 58Z" fill="#fff" stroke="#fff" strokeWidth="5" strokeLinejoin="round" />
    </svg>
  );
}

function Flame() {
  return (
    <svg viewBox="0 0 80 100" className="stk-svg">
      <path d="M40 98 C18 98 4 84 4 64 4 44 18 34 22 16 30 26 32 34 32 40 38 30 44 16 42 2 62 16 76 40 76 64 76 84 62 98 40 98Z" fill="#ff6a1a" />
      <path d="M40 92 C28 92 20 84 20 72 20 60 30 54 32 44 37 52 38 58 38 62 44 56 48 50 48 42 58 52 62 62 62 72 62 84 52 92 40 92Z" fill="#ffc531" />
    </svg>
  );
}

function NameTag() {
  return (
    <div className="stk-card">
      <div className="stk-tag-head"><b>HELLO</b><span>I’M</span></div>
      <div className="stk-tag-body">Variant B</div>
    </div>
  );
}

function CursorTag() {
  return (
    <div className="stk-pointer">
      <svg viewBox="0 0 24 24" className="stk-cursor-arrow"><path d="M3 2 21 10.5 13 13 10 21Z" fill="#111" stroke="#111" strokeWidth="2" strokeLinejoin="round" /></svg>
      <span className="stk-cursor-pill">Creative lead</span>
    </div>
  );
}

function Burst() {
  // A twelve-point starburst, with the demo's lead in it.
  const pts = Array.from({ length: 24 }, (_, i) => {
    const r = i % 2 ? 36 : 48, a = (i / 24) * Math.PI * 2 - Math.PI / 2;
    return `${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
  return (
    <svg viewBox="0 0 100 100" className="stk-svg">
      <polygon points={pts} fill="#ffd23f" strokeLinejoin="round" />
      <text x="50" y="49" textAnchor="middle" className="stk-burst-big">+48%</text>
      <text x="50" y="65" textAnchor="middle" className="stk-burst-small">STRONGER</text>
    </svg>
  );
}

function Eyes() {
  // A wide-eyed screen: two eyes on a little purple TV, watching.
  return (
    <svg viewBox="0 0 100 84" className="stk-svg">
      <rect x="4" y="10" width="92" height="70" rx="20" fill="#7c5cff" />
      <path d="M40 10 L30 0 M60 10 L70 0" stroke="#7c5cff" strokeWidth="6" strokeLinecap="round" />
      <circle cx="34" cy="44" r="15" fill="#fff" /><circle cx="66" cy="44" r="15" fill="#fff" />
      <circle cx="38" cy="47" r="7" fill="#111" /><circle cx="70" cy="47" r="7" fill="#111" />
    </svg>
  );
}

// Where each sticker sits, its size and its tilt. Wide screens: in the side margins, as a share of the page width and
// the hero's height, away from the bottom-left corner, where Peek lives. Narrower screens (n): in the bands above the
// sentence and below the buttons, measured from the hero's top (t) or bottom (b) edge; n: null leaves it out there.
const STICKERS = [
  { key: 'tag', Art: NameTag, left: '2.5%', top: '12%', w: 'clamp(96px, 9vw, 140px)', rot: -9, n: { left: '5%', t: '18px', w: '96px' } },
  { key: 'eyes', Art: Eyes, left: '11%', top: '3%', w: 'clamp(52px, 4.8vw, 72px)', rot: 8, n: { left: '62%', t: '22px', w: '52px' } },
  { key: 'heart', Art: Heart, left: '8%', top: '36%', w: 'clamp(58px, 5.4vw, 82px)', rot: 12, n: { left: '30%', t: '34px', w: '58px' } },
  { key: 'flame', Art: Flame, left: '3%', top: '52%', w: 'clamp(42px, 4vw, 60px)', rot: -14, n: { left: '42%', b: '22px', w: '44px' } },
  { key: 'cursor', Art: CursorTag, right: '2.5%', top: '10%', w: 'auto', rot: -10, n: null },
  { key: 'burst', Art: Burst, right: '7%', top: '30%', w: 'clamp(72px, 6.8vw, 100px)', rot: 10, n: { right: '6%', t: '16px', w: '80px' } },
];

function Sticker({ s, i }) {
  const el = useRef(null);
  const drag = useRef(null);
  const down = e => {
    if (e.button > 0) return;
    const node = el.current;
    const [x, y] = (node.dataset.at || '0,0').split(',').map(Number);
    drag.current = { sx: e.clientX, sy: e.clientY, x, y };
    node.setPointerCapture(e.pointerId);
    node.dataset.held = '';
  };
  const move = e => {
    const d = drag.current;
    if (!d) return;
    const x = d.x + e.clientX - d.sx, y = d.y + e.clientY - d.sy;
    el.current.dataset.at = `${x},${y}`;
    el.current.style.translate = `${x}px ${y}px`;
  };
  const up = () => { drag.current = null; if (el.current) delete el.current.dataset.held; };
  const n = s.n || {};
  const pos = {
    '--l': s.left ?? 'auto', '--r': s.right ?? 'auto', '--t': s.top, '--w': s.w,
    '--nl': n.left ?? 'auto', '--nr': n.right ?? 'auto', '--nt': n.t ?? 'auto', '--nb': n.b ?? 'auto', '--nw': n.w ?? 'auto',
    '--rot': `${s.rot}deg`, '--i': i,
  };
  return (
    <div ref={el} className={`stk stk-${s.key}`} data-wide-only={s.n ? undefined : ''} style={pos} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <div className="stk-art"><s.Art /></div>
    </div>
  );
}

export default function Stickers() {
  return (
    <div className="stickers" aria-hidden="true">
      {STICKERS.map((s, i) => <Sticker key={s.key} s={s} i={i} />)}
    </div>
  );
}
