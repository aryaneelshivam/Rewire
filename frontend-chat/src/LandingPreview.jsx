import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Loader2, Trophy, Zap, TrendingDown, Sparkles, Users, Waves, Wrench, Play, Pause } from 'lucide-react';
import { ANSWERS, Verdict } from './answers';
import { buildInsights } from './insights';
import { TimelinePreview } from './ResultsView';

/**
 * The landing page's preview: the real charts and answers from a finished analysis (the demo, vidA vs vidB), drawn
 * by the same components the app uses. Each tab is a question people ask about their result. The data is fetched
 * only when the section comes into view.
 */
const VIEWS = [
  { key: 'verdict', icon: Trophy, label: 'The verdict', sub: 'Which version wins, by how much, and why.' },
  { key: 'opening', icon: Zap, label: 'How’s the opening?', sub: 'Whether the first seconds grab people.' },
  { key: 'drift', icon: TrendingDown, label: 'Where do people drift?', sub: 'The stretches where attention sags.' },
  { key: 'working', icon: Sparkles, label: 'What’s working?', sub: 'The drivers that carry each version.' },
  { key: 'audience', icon: Users, label: 'Who likes it most?', sub: 'Each age group, side by side.' },
  { key: 'shift', icon: Waves, label: 'How does it shift?', sub: 'What pulls people in, moment by moment.' },
  { key: 'fix', icon: Wrench, label: 'What should I change?', sub: 'Specific edits to try next.' },
];

export default function LandingPreview() {
  const box = useRef(null);
  const [ins, setIns] = useState(null);
  const [data, setData] = useState(null);       // the raw analysis, for the timeline
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState('verdict');

  // Fetch the demo's analysis once the section is near the screen.
  useEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      fetch('/demo-media/analysis.json').then(r => r.json()).then(d => { setData(d); setIns(buildInsights(d)); }, () => setFailed(true));
    }, { rootMargin: '400px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const current = VIEWS.find(v => v.key === view);
  const Answer = view === 'verdict' ? Verdict : ANSWERS[view];

  return (
    <section className="land-section land-preview" id="preview" aria-labelledby="preview-title" ref={box}>
      <h2 id="preview-title">See it on a real analysis</h2>
      <p className="land-section-lede">
        These are the charts and answers Rewire gives you, live from a finished comparison: two versions of a snack ad,
        each shown to 200 simulated viewers. Pick a question.
      </p>
      <div className="lp">
        <div className="lp-tabs" role="tablist" aria-label="Questions about the result">
          {VIEWS.map(v => {
            const Icon = v.icon;
            return (
              <button key={v.key} type="button" role="tab" id={`lp-tab-${v.key}`} aria-selected={view === v.key} aria-controls="lp-panel"
                className="lp-tab" onClick={e => { setView(v.key); e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }); }}>
                <span className="lp-tab-icon"><Icon size={17} strokeWidth={1.9} aria-hidden="true" /></span>
                <span className="lp-tab-text"><strong>{v.label}</strong><small>{v.sub}</small></span>
              </button>
            );
          })}
        </div>

        <div className="lp-window" role="tabpanel" id="lp-panel" aria-labelledby={`lp-tab-${view}`}>
          <div className="lp-bar" aria-hidden="true">
            <span className="lp-dots"><i /><i /><i /></span>
            <span className="lp-title">vidA vs vidB · Ask Rewire</span>
          </div>
          <div className="lp-body">
            <div className="msg msg-user lp-q"><p className="bubble">{current.key === 'verdict' ? 'Which one works better?' : current.label}</p></div>
            {ins ? (
              <div className="lp-answer" key={view}><Answer ins={ins} /></div>
            ) : (
              <p className="lp-wait">{failed ? 'The preview couldn’t load. Open the demo instead.' : <><Loader2 size={18} className="spin" aria-hidden="true" />Loading a real result…</>}</p>
            )}
          </div>
        </div>
      </div>
      <h3 className="lp-sub">Both versions, second by second</h3>
      <p className="land-section-lede">
        The timeline lines the two versions up on one time axis: scenes, dialogue and key moments, then attention, each
        audience and the driver rising most. Click anywhere to move the playhead, or drag to select a stretch.
      </p>
      <div className="lp-window lp-timeline">
        <div className="lp-bar">
          <span className="lp-dots" aria-hidden="true"><i /><i /><i /></span>
          <span className="lp-title">vidA vs vidB · Timeline</span>
          <button type="button" className="lp-play" onClick={() => setPlaying(p => !p)} disabled={!ins} aria-pressed={playing}>
            {playing ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}{playing ? 'Pause' : 'Play through'}
          </button>
        </div>
        <div className="lp-body lp-timeline-body">
          {ins && data ? (
            <TimelinePreview overview={data.overview} media={data.status.media} ins={ins} winner={ins.verdict.winner ?? 'A'} playing={playing} />
          ) : (
            <p className="lp-wait">{failed ? 'The preview couldn’t load. Open the demo instead.' : <><Loader2 size={18} className="spin" aria-hidden="true" />Loading a real result…</>}</p>
          )}
        </div>
      </div>
      <a className="land-btn lp-cta" href="/demo">Open the full demo, with the video and timeline<ArrowRight size={18} aria-hidden="true" /></a>
    </section>
  );
}
