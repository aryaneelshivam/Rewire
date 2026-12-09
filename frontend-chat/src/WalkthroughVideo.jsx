import React, { useRef, useState } from 'react';
import { Play } from 'lucide-react';

/**
 * The product walkthrough on the landing page: a 50-second video of the whole journey (sign in, drop in two cuts, the
 * audience, the verdict, the timeline, a question, the export to an editor, sharing). Rendered from
 * marketing/walkthrough.jsx; nothing loads until it's played, apart from the poster.
 */
export default function WalkthroughVideo() {
  const video = useRef(null);
  const [started, setStarted] = useState(false);
  const play = () => { setStarted(true); video.current?.play().catch(() => {}); };
  return (
    <div className="land-walk-frame" data-started={started || undefined}>
      <video ref={video} className="land-walk-video" src="/walkthrough/rewire-walkthrough.mp4" poster="/walkthrough/poster.jpg"
        preload="none" playsInline muted controls={started} aria-label="Rewire walkthrough: the whole journey, from signing in to exporting to a video editor" />
      {!started && (
        <button type="button" className="land-walk-play" onClick={play} aria-label="Play the walkthrough video, 50 seconds">
          <span className="land-walk-orb"><Play size={30} fill="currentColor" aria-hidden="true" /></span>
          <span className="land-walk-meta">Watch the walkthrough <small>0:50 · no sound</small></span>
        </button>
      )}
    </div>
  );
}
