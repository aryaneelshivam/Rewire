import React, { useEffect, useState } from 'react';
import { VIEWERS } from './audience';
import { EaseWidth } from './ChipProse';

const SIZES = [];
for (let n = VIEWERS.min; n <= VIEWERS.max; n += VIEWERS.step) SIZES.push(n);

// One loop: hold on the standard size, roll up a step at a time, hold on the largest, roll back down.
const FIRST_HOLD = 1800, ROLL = 420, STEP_HOLD = 650, LAST_HOLD = 2200, BACK = 650;
const ease = t => 1 - (1 - t) ** 3;
const fmt = n => n.toLocaleString('en-US');

function valueAt(ms) {
  if (ms < FIRST_HOLD) return SIZES[0];
  let t = ms - FIRST_HOLD;
  for (let i = 1; i < SIZES.length; i++) {
    if (t < ROLL) return SIZES[i - 1] + (SIZES[i] - SIZES[i - 1]) * ease(t / ROLL);
    t -= ROLL;
    const hold = i === SIZES.length - 1 ? LAST_HOLD : STEP_HOLD;
    if (t < hold) return SIZES[i];
    t -= hold;
  }
  return SIZES.at(-1) + (SIZES[0] - SIZES.at(-1)) * ease(Math.min(1, t / BACK));
}
const LOOP = FIRST_HOLD + (SIZES.length - 1) * (ROLL + STEP_HOLD) - STEP_HOLD + LAST_HOLD + BACK;

/**
 * The audience size, counting up through the sizes people can pick (200 to 1,000, in steps of 100). Screen readers
 * hear the range once; with reduced motion it stays on the standard size.
 */
export default function ViewerCount() {
  const [n, setN] = useState(SIZES[0]);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    let raf; const start = performance.now();
    const tick = now => { setN(Math.round(valueAt((now - start) % LOOP))); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <>
      <EaseWidth aria-hidden="true"><span className="cp-count">{fmt(n)}</span></EaseWidth>
      <span className="sr-only">{fmt(SIZES[0])} to {fmt(SIZES.at(-1))}</span>
    </>
  );
}
