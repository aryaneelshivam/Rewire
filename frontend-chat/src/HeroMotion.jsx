import React, { useEffect } from 'react';

/**
 * Motion for the hero: words that spring up one after another, objects that pop in, and a pointer parallax driven by
 * a real spring (stiffness and damping), so the corner shapes and objects drift after the cursor and settle with a
 * little give instead of following it rigidly.
 */

/** Splits a phrase into words that rise in turn. `from` is the stagger index of the first word. */
export function Words({ text, from = 0 }) {
  const words = text.split(' ');
  return words.map((w, k) => (
    <React.Fragment key={k}>
      <span className="hw" style={{ '--i': from + k }}>{w}</span>{k < words.length - 1 ? ' ' : ''}
    </React.Fragment>
  ));
}

/** Wraps an object (switch, jelly, clip) so it pops in at stagger index `i`. */
export const Pop = ({ i, children }) => <span className="hm-pop" style={{ '--i': i }}>{children}</span>;

/** Sets --px and --py (-1 to 1) on the element, following the pointer through a damped spring. */
export function useSpringPointer(ref) {
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    if (!window.matchMedia?.('(pointer: fine)').matches) return undefined;
    const K = 90, C = 13; // stiffness, damping
    const pos = { x: 0, y: 0 }, vel = { x: 0, y: 0 }, goal = { x: 0, y: 0 };
    let raf = 0, last = 0;
    const step = now => {
      const dt = Math.min(0.032, (now - last) / 1000 || 0.016); last = now;
      for (const a of ['x', 'y']) {
        vel[a] += (K * (goal[a] - pos[a]) - C * vel[a]) * dt;
        pos[a] += vel[a] * dt;
      }
      el.style.setProperty('--px', pos.x.toFixed(4));
      el.style.setProperty('--py', pos.y.toFixed(4));
      const still = Math.abs(goal.x - pos.x) + Math.abs(goal.y - pos.y) + Math.abs(vel.x) + Math.abs(vel.y) < 0.001;
      raf = still ? 0 : requestAnimationFrame(step);
    };
    const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
    const move = e => {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0) return;
      goal.x = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width * 2 - 1));
      goal.y = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height * 2 - 1));
      kick();
    };
    const leave = () => { goal.x = 0; goal.y = 0; kick(); };
    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerleave', leave);
    return () => {
      window.removeEventListener('pointermove', move);
      document.removeEventListener('pointerleave', leave);
      cancelAnimationFrame(raf);
    };
  }, [ref]);
}
