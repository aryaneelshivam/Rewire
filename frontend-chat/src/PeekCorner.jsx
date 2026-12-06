import React, { useEffect, useState } from 'react';
import Peek from './Peek';

/**
 * Peek keeps you company on the landing page's first screen: it pops up from the bottom-left edge once the page
 * loads and stays there, idling (hover it and it says hello). When the hero scrolls away it ducks back down, and
 * it pops up again when you scroll back to the top.
 */
export default function PeekCorner() {
  const [away, setAway] = useState(false);
  useEffect(() => {
    const hero = document.querySelector('.land-hero');
    if (!hero) return undefined;
    const io = new IntersectionObserver(([e]) => setAway(e.intersectionRatio < 0.45), { threshold: [0, 0.45, 1] });
    io.observe(hero);
    return () => io.disconnect();
  }, []);
  return (
    <div className="peek-corner" data-away={away || undefined} aria-hidden={away || undefined}>
      <Peek size={null} state="idle" label="Peek, Rewire's mascot" />
    </div>
  );
}
