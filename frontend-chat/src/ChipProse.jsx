import React, { Children, cloneElement, isValidElement, useEffect, useLayoutEffect, useRef, useState } from 'react';

/**
 * Sentence-led text with the key facts set as chips: large prose, and inside it tinted pills, each led by a small
 * coloured tile (an icon, a picture or a mark), then the value in the tile's colour. Used on the landing page.
 *
 *   <Prose as="h1">Hi, I'm <Ink><Avatar>…</Avatar>Peek.</Ink> Show me <Chip icon={Film}>your ad</Chip> …</Prose>
 *
 * Chips without a tone get the next colour in TONES, in reading order, so neighbours never match.
 */
const TONES = ['blue', 'orange', 'green', 'purple', 'red', 'teal', 'pink', 'yellow'];

// Walks the sentence (through fragments and plain elements) and hands each untoned chip the next colour. With
// reveal, it also wraps each word and each chip in a .cp-w unit, the steps the scroll reveal lights up in order.
function paint(children, state, reveal) {
  return Children.map(children, c => {
    if (typeof c === 'string') {
      if (!reveal) return c;
      return c.split(/(\s+)/).map((w, k) => (!w || /^\s+$/.test(w) ? w : <span key={k} className="cp-w">{w}</span>));
    }
    if (!isValidElement(c)) return c;
    if (c.type === Chip || c.type === CyclingChip) {
      const chip = c.props.tone ? c : cloneElement(c, { tone: TONES[state.i++ % TONES.length] });
      return reveal ? <span className="cp-w">{chip}</span> : chip;
    }
    if (typeof c.type === 'string' || c.type === React.Fragment) return c.props.children == null ? c : cloneElement(c, {}, paint(c.props.children, state, reveal));
    return reveal ? <span className="cp-w">{c}</span> : c;
  });
}

/**
 * Lights the sentence up word by word as it scrolls through the screen: each .cp-w unit turns on once the reading
 * position passes it. Reduced motion shows it all at once.
 */
function useScrollReveal(ref, on) {
  useEffect(() => {
    const el = ref.current;
    if (!on || !el) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    el.dataset.reveal = '';
    let raf = 0;
    const update = () => {
      raf = 0;
      const units = el.querySelectorAll('.cp-w');   // read each time: the sentence can change (the demo's loads late)
      const r = el.getBoundingClientRect(), vh = window.innerHeight;
      // 0 when the sentence's top reaches 80% down the screen, 1 when its bottom reaches 72%: done by the time its
      // section has settled in view.
      const p = Math.min(1, Math.max(0, (vh * 0.8 - r.top) / (r.height + vh * 0.08)));
      const lit = Math.round(p * units.length);
      units.forEach((u, i) => u.classList.toggle('on', i < lit));
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', ask, { passive: true, capture: true });
    window.addEventListener('resize', ask);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', ask, { capture: true }); window.removeEventListener('resize', ask); delete el.dataset.reveal; };
  }, [ref, on]);
}

export function Prose({ as: Tag = 'p', className = '', start = 0, reveal = false, children, ...rest }) {
  const ref = useRef(null);
  useScrollReveal(ref, reveal);
  return <Tag ref={ref} className={`cp ${className}`} {...rest}>{paint(children, { i: start }, reveal)}</Tag>;
}

/** A fact in the sentence: a tile with an icon (a lucide component), a picture, or a text mark, then its value. */
export function Chip({ icon: Icon, img, mark, children, tone = 'blue', tail }) {
  const pill = (
    <span className="cp-chip" data-tone={tone}>
      {Icon && <span className="cp-tile" aria-hidden="true"><Icon className="cp-icon" strokeWidth={2.4} /></span>}
      {img && <img className="cp-tile cp-img" src={img} alt="" />}
      {mark && <span className="cp-tile cp-mark" aria-hidden="true">{mark}</span>}
      <span>{children}</span>
    </span>
  );
  // Punctuation right after a pill stays on its line, rather than wrapping alone.
  return tail ? <span className="cp-nb">{pill}{tail}</span> : pill;
}

/**
 * Text whose width changes (a cycling word, a counting number): the box eases to each new width, so the words after
 * it glide rather than jump.
 */
export function EaseWidth({ children, ...rest }) {
  const box = useRef(null);
  const fit = () => { const b = box.current; if (b?.firstElementChild) b.style.width = `${b.firstElementChild.offsetWidth}px`; };
  useLayoutEffect(fit);   // after every change of text
  useEffect(() => { addEventListener('resize', fit); return () => removeEventListener('resize', fit); }, []);
  return <span ref={box} className="cp-ease" {...rest}><span className="cp-ease-in">{children}</span></span>;
}

/** Words that stand out in ink without a pill, like a name. */
export const Ink = ({ children }) => <span className="cp-ink">{children}</span>;

/** A small round picture set into the line, like a face before a name. */
export const Avatar = ({ children }) => <span className="cp-avatar" aria-hidden="true">{children}</span>;

/**
 * A chip that cycles through several values, each with its own icon: [{ icon, text }]. The new value slides in.
 * Screen readers hear the whole list once (label); with reduced motion it stays on the first value.
 */
export function CyclingChip({ items, label, every = 1800, tone = 'blue' }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const id = setInterval(() => setI(n => (n + 1) % items.length), every);
    return () => clearInterval(id);
  }, [items.length, every]);
  const { icon: Icon, text } = items[i];
  return (
    <span className="cp-chip cp-cycle" data-tone={tone}>
      <span className="cp-tile" aria-hidden="true"><Icon key={i} className="cp-icon cp-swap" strokeWidth={2.4} /></span>
      <EaseWidth aria-hidden="true"><span key={i} className="cp-swap">{text}</span></EaseWidth>
      <span className="sr-only">{label}</span>
    </span>
  );
}
