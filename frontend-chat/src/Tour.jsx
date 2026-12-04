import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import Peek from './Peek';

// The tour re-renders as the page scrolls under it; Peek only needs to when its mood changes.
const TourPeek = React.memo(Peek);
const RADIUS = 14;
const REDUCED = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** An SVG path: the whole screen, minus a rounded rectangle (with the even-odd rule, the hole stays clear). */
function cutout(w, h, b) {
  const r = Math.min(RADIUS, b.width / 2, b.height / 2);
  const { left: x, top: y, width: bw, height: bh } = b;
  const hole = `M${x + r} ${y}H${x + bw - r}A${r} ${r} 0 0 1 ${x + bw} ${y + r}V${y + bh - r}A${r} ${r} 0 0 1 ${x + bw - r} ${y + bh}`
    + `H${x + r}A${r} ${r} 0 0 1 ${x} ${y + bh - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
  return { dim: `M0 0H${w}V${h}H0Z${hole}`, ring: hole };
}

/**
 * A guided tour with Peek: one part of the page at a time is lit up (the rest dimmed), with Peek beside it in a card
 * saying what it is and how to use it. The lit part stays usable, so people can try it as they go.
 *
 * steps: [{ target?, title, body, mood?, chat?, menu? }]
 *   target(ctx) → the element to light up; none means a card in the middle of the screen. A step whose element
 *   isn't on the page (a phone layout leaves some out) is skipped.
 *   chat: 'open' opens the conversation first; 'closed' closes it where it would cover the page (phones).
 *   menu: true opens the history sidebar for that step; every other step closes it.
 * ctx: { wide, setChat(open), setMenu(open) } from the app.
 */
const PAD = 6;      // breathing room around the lit element
const GAP = 14;     // between the element and the card
const EDGE = 12;    // between the card and the screen's edge

export default function Tour({ steps, ctx, onClose }) {
  const [i, setI] = useState(0);
  const [rect, setRect] = useState(null);
  const [size, setSize] = useState({ w: 360, h: 220 });
  const [view, setView] = useState({ w: window.innerWidth, h: window.innerHeight });
  const card = useRef(null);
  const next = useRef(null);
  const dir = useRef(1);
  const step = steps[i];
  const last = i === steps.length - 1;
  const dim = useRef(null);
  const ring = useRef(null);
  const want = useRef(null);
  const go = n => { dir.current = n > i ? 1 : -1; if (n >= steps.length) onClose(); else if (n >= 0) setI(n); };

  // Get the page ready for the step, find its element, bring it into view, then follow it as the page moves.
  useEffect(() => {
    let live = true;
    let frame;
    setRect(null);
    if (step.chat === 'open') ctx.setChat(true);
    if (step.chat === 'closed' && !ctx.wide) ctx.setChat(false);
    ctx.setMenu(!!step.menu);
    if (!step.target) return undefined;
    const since = performance.now();
    let el = null;
    const follow = () => {
      if (!live) return;
      const r = el.getBoundingClientRect();
      setRect(old => (old && Math.abs(old.top - r.top) < 0.5 && Math.abs(old.left - r.left) < 0.5
        && Math.abs(old.width - r.width) < 0.5 && Math.abs(old.height - r.height) < 0.5
        ? old : { top: r.top, left: r.left, width: r.width, height: r.height }));
      frame = requestAnimationFrame(follow);
    };
    const find = () => {
      if (!live) return;
      el = step.target(ctx);
      if (el && el.getBoundingClientRect().width > 0) {
        el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' });
        follow();
      } else if (performance.now() - since > 1600) {
        go(i + dir.current);   // not on this layout: on to the next one
      } else {
        frame = requestAnimationFrame(find);
      }
    };
    // Opening the chat or the sidebar slides it in: give it a moment to land before looking.
    const wait = setTimeout(find, step.chat || step.menu ? 380 : 60);
    return () => { live = false; clearTimeout(wait); cancelAnimationFrame(frame); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i]);

  useLayoutEffect(() => {
    const el = card.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(() => setSize({ w: el.offsetWidth, h: el.offsetHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const resize = () => setView({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);
  useEffect(() => { next.current?.focus({ preventScroll: true }); }, [i]);
  useEffect(() => {
    const key = e => {
      if (e.target.closest?.('input, textarea, [contenteditable]')) return;
      if (e.key === 'Escape') { e.preventDefault(); onClose(); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  // Leaving puts the sidebar back.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => () => ctx.setMenu(false), []);

  const hole = rect && {
    top: Math.max(0, rect.top - PAD), left: Math.max(0, rect.left - PAD),
    width: rect.width + PAD * 2, height: rect.height + PAD * 2,
  };
  want.current = hole ?? { top: view.h / 2, left: view.w / 2, width: 0, height: 0 };
  // The spotlight glides from one part of the page to the next, drawn straight into the SVG each frame.
  useEffect(() => {
    let frame;
    let cur = null;
    let then = performance.now();
    const draw = now => {
      const t = want.current;
      // Eased by elapsed time, not by frame, so it arrives on time even when frames are slow.
      const k = REDUCED ? 1 : 1 - Math.exp(-Math.max(0, now - then) / 90);
      then = now;
      cur = cur ? Object.fromEntries(Object.keys(t).map(key => [key, cur[key] + (t[key] - cur[key]) * k])) : { ...t };
      const { dim: d, ring: rd } = cutout(window.innerWidth, window.innerHeight, cur);
      dim.current?.setAttribute('d', d);
      ring.current?.setAttribute('d', rd);
      ring.current?.setAttribute('opacity', cur.width > 4 ? 1 : 0);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);
  const docked = view.w < 640;
  const place = () => {
    const { w, h } = size;
    if (!hole) return { left: (view.w - w) / 2, top: (view.h - h) / 2 };
    // Phones: the card sits at the top or bottom edge, away from what it's about.
    if (docked) return { left: EDGE, top: hole.top + hole.height / 2 < view.h / 2 ? view.h - h - EDGE : EDGE };
    const right = hole.left + hole.width;
    const bottom = hole.top + hole.height;
    const x = v => Math.max(EDGE, Math.min(view.w - w - EDGE, v));
    const y = v => Math.max(EDGE, Math.min(view.h - h - EDGE, v));
    if (view.w - right - GAP - EDGE >= w) return { left: right + GAP, top: y(hole.top) };
    if (hole.left - GAP - EDGE >= w) return { left: hole.left - GAP - w, top: y(hole.top) };
    if (view.h - bottom - GAP - EDGE >= h) return { left: x(hole.left), top: bottom + GAP };
    if (hole.top - GAP - EDGE >= h) return { left: x(hole.left), top: hole.top - GAP - h };
    return { left: view.w - w - EDGE, top: view.h - h - EDGE };   // no room beside it: over its corner
  };
  const at = place();
  // Four panels around the lit element catch clicks on the rest of the page; the element itself stays usable.
  const shields = hole
    ? [
      { top: 0, left: 0, width: '100%', height: hole.top },
      { top: hole.top + hole.height, left: 0, width: '100%', bottom: 0 },
      { top: hole.top, left: 0, width: hole.left, height: hole.height },
      { top: hole.top, left: hole.left + hole.width, right: 0, height: hole.height },
    ]
    : [{ inset: 0 }];

  return (
    <div className="tour" data-centered={!step.target || undefined}>
      {shields.map((s, n) => <div key={n} className="tour-shield" style={s} aria-hidden="true" />)}
      <svg className="tour-dim" width="100%" height="100%" aria-hidden="true">
        <path ref={dim} fillRule="evenodd" />
        <path ref={ring} className="tour-ring" />
      </svg>
      <section ref={card} className="tour-card" data-docked={docked || undefined} style={at}
        role="dialog" aria-modal="false" aria-labelledby="tour-title" aria-describedby="tour-body">
        <div className="tour-top">
          <TourPeek className="tour-peek" size={58} state={step.mood ?? 'idle'} intro={false} interactive={false} floor={0.5} />
          <div className="tour-heading">
            <p className="tour-count">{i + 1} of {steps.length}</p>
            <h2 id="tour-title" className="tour-title">{step.title}</h2>
          </div>
          <button type="button" className="icon-btn tour-x" onClick={onClose} aria-label="End the tour"><X size={17} /></button>
        </div>
        <p id="tour-body" className="tour-body" aria-live="polite">{step.body}</p>
        {step.try && <p className="tour-try">{step.try}</p>}
        <div className="tour-progress" aria-hidden="true"><span style={{ width: `${((i + 1) / steps.length) * 100}%` }} /></div>
        <footer className="tour-foot">
          <button type="button" className="tour-skip" onClick={onClose}>{last ? 'Close' : 'Skip tour'}</button>
          <span className="tour-nav">
            {i > 0 && <button type="button" className="tour-btn" onClick={() => go(i - 1)}><ArrowLeft size={15} aria-hidden="true" />Back</button>}
            {last && step.action}
            {!last && <button ref={next} type="button" className="tour-btn primary" onClick={() => go(i + 1)}>{i === 0 ? 'Show me' : 'Next'}<ArrowRight size={15} aria-hidden="true" /></button>}
          </span>
        </footer>
      </section>
    </div>
  );
}
