import React, { useEffect, useState } from 'react';
import { EaseWidth } from './ChipProse';
import { Eye } from 'lucide-react';

/**
 * Small tactile objects set into the hero sentence between the words: a soft switch that flicks on and off, a
 * glossy jelly shape that sways, and a clip of the demo ads in a glowing frame. Sized in em, so they scale with the
 * text. Decoration only: hidden from screen readers.
 */

// A short, soft "tick" made in the browser, so the switch sounds like a real one. No audio file needed.
let audio;
function tick(on) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(on ? 1900 : 1500, t);
    o.frequency.exponentialRampToValueAtTime(on ? 900 : 700, t + 0.03);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    o.connect(g).connect(audio.destination);
    o.start(t); o.stop(t + 0.05);
  } catch { /* no sound is fine */ }
}

export function Switch() {
  const [on, setOn] = useState(false);
  const flip = () => {
    setOn(v => { tick(!v); return !v; });
    navigator.vibrate?.(8);
  };
  return (
    <button type="button" role="switch" aria-checked={on} aria-label="Toggle switch" className="ho ho-switch"
      data-on={on || undefined} onClick={flip}>
      <span className="ho-knob" aria-hidden="true"><Eye strokeWidth={1.8} /></span>
      <span className="ho-lens" aria-hidden="true" />
    </button>
  );
}

export function Jelly() {
  return (
    <span className="ho ho-jelly" aria-hidden="true">
      <svg viewBox="0 0 100 100">
        <defs>
          <radialGradient id="ho-jelly-fill" cx="38%" cy="32%" r="75%">
            <stop offset="0" stopColor="#ffc2ad" />
            <stop offset=".45" stopColor="#ff6a55" />
            <stop offset="1" stopColor="#d8322e" />
          </radialGradient>
          <filter id="ho-jelly-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4" /></filter>
        </defs>
        <g transform="rotate(45 50 50)">
          <rect x="36" y="8" width="28" height="84" rx="14" fill="url(#ho-jelly-fill)" />
          <rect x="8" y="36" width="84" height="28" rx="14" fill="url(#ho-jelly-fill)" />
        </g>
        <ellipse cx="38" cy="34" rx="12" ry="7" fill="#fff" opacity=".55" filter="url(#ho-jelly-soft)" />
      </svg>
    </span>
  );
}

export function Clip() {
  return (
    <span className="ho ho-clip" aria-hidden="true">
      <img src="/demo-media/A.jpg" alt="" draggable="false" />
      <img src="/demo-media/B.jpg" alt="" draggable="false" className="ho-clip-b" />
    </span>
  );
}

/** A coloured word that cycles through a list, its width easing between words so the line never jumps. */
export function CycleWord({ words, every = 1800, className = '' }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const id = setInterval(() => setI(n => (n + 1) % words.length), every);
    return () => clearInterval(id);
  }, [words.length, every]);
  return (
    <span className={`ho-word ${className}`}>
      <EaseWidth aria-hidden="true"><span key={i} className="cp-swap">{words[i]}</span></EaseWidth>
      <span className="sr-only">{words[0]}</span>
    </span>
  );
}
