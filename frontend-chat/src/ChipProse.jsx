import React, { Children, cloneElement, isValidElement } from 'react';

/**
 * Sentence-led text with the key facts set as chips: large prose, and inside it tinted pills, each led by a small
 * coloured tile (an icon, a picture or a mark), then the value in the tile's colour. Used on the landing page.
 *
 *   <Prose as="h1">Hi, I'm <Ink><Avatar>…</Avatar>Peek.</Ink> Show me <Chip icon={Film}>your ad</Chip> …</Prose>
 *
 * Chips without a tone get the next colour in TONES, in reading order, so neighbours never match.
 */
const TONES = ['blue', 'orange', 'green', 'purple', 'red', 'teal', 'pink', 'yellow'];

// Walks the sentence (through fragments and plain elements) and hands each untoned chip the next colour.
function paint(children, state) {
  return Children.map(children, c => {
    if (!isValidElement(c)) return c;
    if (c.type === Chip) return c.props.tone ? c : cloneElement(c, { tone: TONES[state.i++ % TONES.length] });
    if (typeof c.type === 'string' || c.type === React.Fragment) return c.props.children == null ? c : cloneElement(c, {}, paint(c.props.children, state));
    return c;
  });
}

export function Prose({ as: Tag = 'p', className = '', start = 0, children, ...rest }) {
  return <Tag className={`cp ${className}`} {...rest}>{paint(children, { i: start })}</Tag>;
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

/** Words that stand out in ink without a pill, like a name. */
export const Ink = ({ children }) => <span className="cp-ink">{children}</span>;

/** A small round picture set into the line, like a face before a name. */
export const Avatar = ({ children }) => <span className="cp-avatar" aria-hidden="true">{children}</span>;
