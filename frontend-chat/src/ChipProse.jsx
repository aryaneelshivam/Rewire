import React from 'react';

/**
 * Sentence-led text with the key facts set as chips: large, soft-grey prose, and inside it rounded pills (an icon,
 * a picture or a mark, then the value) in dark ink. Used on the landing page.
 *
 *   <Prose as="h1">Hi, I'm <Ink><Avatar src=… />Peek.</Ink> Show me <Chip icon={Film}>your ad</Chip> …</Prose>
 */
export function Prose({ as: Tag = 'p', className = '', children, ...rest }) {
  return <Tag className={`cp ${className}`} {...rest}>{children}</Tag>;
}

/** A fact in the sentence: a pill with an icon (a lucide component), a picture, or a text mark, then its value. */
export function Chip({ icon: Icon, img, mark, children, tone, tail }) {
  const pill = (
    <span className="cp-chip" data-tone={tone}>
      {Icon && <Icon className="cp-icon" strokeWidth={2.2} aria-hidden="true" />}
      {img && <img className="cp-img" src={img} alt="" />}
      {mark && <span className="cp-mark" aria-hidden="true">{mark}</span>}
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
