import React from 'react';

/**
 * Big flat shapes in soft gradients that sit in the hero's corners and run off the edges: a four-point star, an
 * asterisk, a circle, a heart and a triangle. Decoration only, behind the text.
 */
const G = ({ id, a, b }) => (
  <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stopColor={a} />
    <stop offset="1" stopColor={b} />
  </linearGradient>
);

export default function CornerShapes() {
  return (
    <div className="cs" aria-hidden="true">
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <defs>
          <G id="cs-sun" a="#f9c74f" b="#ef8a3c" />
          <G id="cs-leaf" a="#a3dd55" b="#86b98a" />
          <G id="cs-sky" a="#7f8cf5" b="#7aa3f7" />
          <G id="cs-plum" a="#7b6fc4" b="#c99be0" />
          <G id="cs-lilac" a="#d7b4f5" b="#b48cf0" />
        </defs>
      </svg>
      {/* four-point star, top left */}
      <svg className="cs-s cs-star" viewBox="0 0 200 200">
        <path fill="url(#cs-sun)" d="M100 0 C108 70 130 92 200 100 C130 108 108 130 100 200 C92 130 70 108 0 100 C70 92 92 70 100 0Z" />
      </svg>
      {/* asterisk, top right */}
      <svg className="cs-s cs-ast" viewBox="0 0 200 200">
        <g fill="url(#cs-leaf)">
          {[0, 60, 120].map((r) => <rect key={r} x="78" y="0" width="44" height="200" rx="4" transform={`rotate(${r} 100 100)`} />)}
        </g>
      </svg>
      {/* circle, left */}
      <svg className="cs-s cs-dot" viewBox="0 0 200 200"><circle cx="100" cy="100" r="100" fill="url(#cs-sky)" /></svg>
      {/* heart, bottom */}
      <svg className="cs-s cs-heart" viewBox="0 0 200 180">
        <path fill="url(#cs-plum)" d="M100 40 C120 0 200 0 200 70 C200 120 140 160 100 180 C60 160 0 120 0 70 C0 0 80 0 100 40Z" />
      </svg>
      {/* triangle, right */}
      <svg className="cs-s cs-tri" viewBox="0 0 200 200">
        <path fill="url(#cs-lilac)" d="M120 0 L200 200 L0 200Z" />
      </svg>
    </div>
  );
}
