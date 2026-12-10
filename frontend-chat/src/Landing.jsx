import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { installTactile } from './tactile';
import { Dialog } from '@base-ui/react/dialog';
import { Workflow, ArrowRight, PlayCircle, LogIn, X, Megaphone, AudioLines, Music, Mic, UploadCloud, Users, Lightbulb, Trophy, Activity, PieChart, Sparkles, MessageCircle, Share2, Check,
  Film, Timer, ArrowLeftRight, TrendingDown, FileText, Gift, Palette, Tag, Briefcase, KeyRound, Coins, Vote } from 'lucide-react';
import SignInScreen from '@/auth/SignInScreen';
import Peek from './Peek';
import WaitlistDialog from './WaitlistDialog';
import LandingPreview from './LandingPreview';
import ViewerCount from './ViewerCount';
import PeekCorner from './PeekCorner';
import CornerShapes from './CornerShapes';
import WalkthroughVideo from './WalkthroughVideo';
import { Switch, Jelly, Clip, CycleWord } from './HeroObjects';
import { Words, Pop, useSpringPointer } from './HeroMotion';
const EDITOR_MARKS = [
  { name: 'Premiere Pro', logo: '/logos/premiere-pro.svg' },
  { name: 'After Effects', logo: '/logos/after-effects.svg' },
  { name: 'DaVinci Resolve', logo: '/logos/davinci-resolve.png' },
  { name: 'Audition', logo: '/logos/audition.svg' },
  { name: 'Audacity', logo: '/logos/audacity.svg' },
];
const HERO_WORDS = ['advert', 'podcast', 'video', 'song', 'audio', 'script', 'creative'];
import { Prose, Chip, CyclingChip } from './ChipProse';

// What people can bring, cycled in the hero's first chip.
const FORMATS = [
  { icon: Megaphone, text: 'your advert' }, { icon: Sparkles, text: 'your creative' }, { icon: Film, text: 'your video' },
  { icon: AudioLines, text: 'your audio' }, { icon: Music, text: 'your song' }, { icon: Mic, text: 'your podcast' },
  { icon: FileText, text: 'your script' },
];

// Pricing: the pilot is open (invited testers get test credits); Pro and Team have no prices yet.
const PLANS = [
  {
    id: 'pilot', name: 'Pilot', price: 'Free', note: 'while the pilot runs', badge: 'Open now',
    blurb: 'For creators, brands and agencies who want to test Rewire on real ads and help shape it.',
    features: ['Test credits for your own ads', 'Video and audio, up to 3 minutes', 'Compare two versions head to head',
      '200 to 1,000 simulated viewers', 'The assistant, share cards and reports'],
    cta: 'Join the waitlist', action: 'join',
  },
  {
    id: 'pro', name: 'Pro', price: 'Coming soon', note: 'priced at launch',
    blurb: 'For creators and brands who test their ads every week.',
    features: ['Everything in Pilot', 'Monthly credits for regular testing', 'Your full history of analyses', 'Priority support'],
    cta: 'Get notified', action: 'join',
  },
  {
    id: 'team', name: 'Team', price: 'Talk to us', note: 'custom pricing',
    blurb: 'For agencies and in-house teams testing for several brands or clients.',
    features: ['Everything in Pro', 'Seats for your whole team', 'A shared workspace', 'Invoicing'],
    cta: 'Talk to us', action: 'join',
  },
];

/**
 * Fades each screen-sized section (the hero, each section, the pilot band) by where it sits: it comes up as it
 * enters from below, and goes once its bottom passes into the top part of the screen. Reduced motion leaves them be.
 */
function fadeAsYouGo(page) {
  if (!page || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return () => {};
  const clamp = v => Math.min(1, Math.max(0, v));
  let raf = 0;
  const update = () => {
    raf = 0;
    const vh = window.innerHeight;
    page.querySelectorAll('.land-hero, .land-section, .land-stage').forEach(el => {
      const r = el.getBoundingClientRect();
      // A crossfade: the old section goes as its bottom rises from 60% to 30% of the screen, while the next comes
      // in as its top does the same, so they swap halfway and never share the screen at full strength.
      const enter = clamp((vh * 0.6 - r.top) / (vh * 0.3));
      const leave = clamp((r.bottom - vh * 0.3) / (vh * 0.3));
      const o = Math.min(enter, leave);
      el.style.opacity = o.toFixed(3);
      el.style.transform = o < 1 ? `translateY(${((1 - o) * (leave < enter ? -16 : 16)).toFixed(1)}px)` : '';
      el.style.pointerEvents = o < 0.05 ? 'none' : '';
    });
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(update); };
  update();
  window.addEventListener('scroll', ask, { passive: true, capture: true });
  window.addEventListener('resize', ask);
  // The preview grows once its data loads, which moves everything below it.
  const ro = new ResizeObserver(ask);
  ro.observe(page);
  return () => { cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener('scroll', ask, { capture: true }); window.removeEventListener('resize', ask); };
}

/**
 * The front door: what Rewire is, a way to join the pilot waitlist, the demo, and sign-in for people already
 * invited. Signed-out visitors land here.
 */
export default function Landing() {
  const [joining, setJoining] = useState(false);
  const join = () => setJoining(true);
  const [signingIn, setSigningIn] = useState(false);
  const toSignIn = () => setSigningIn(true);

  // Clicks you can hear and feel, while the landing page is up.
  useEffect(() => installTactile(), []);

  // One section at a time: as a section scrolls up and away, it fades out, so only the one being read is seen.
  useEffect(() => fadeAsYouGo(root.current), []);
  const hero = useRef(null);
  useSpringPointer(hero);

  // The hero fills the first screen: tell it how tall the header is.
  const root = useRef(null);
  useLayoutEffect(() => {
    const el = root.current;
    const nav = el.querySelector('.land-nav');
    const measure = () => el.style.setProperty('--land-chrome', `${nav.offsetHeight}px`);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(nav);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="land" ref={root}>
      <header className="land-nav">
        <a className="land-brand" href="/" aria-label="Rewire home"><Workflow size={24} strokeWidth={2.25} aria-hidden="true" />rewire</a>
        <nav className="land-links" aria-label="Rewire">
          <a href="#how">How it works</a>
          <a href="#walkthrough">Walkthrough</a>
          <a href="#preview">Preview</a>
          <a href="#pricing">Pricing</a>
          <a href="/demo">Demo</a>
        </nav>
        <div className="land-nav-ctas">
          <button type="button" className="land-btn small" data-tone="mint" onClick={toSignIn}><LogIn size={15} aria-hidden="true" />Sign in</button>
          <button type="button" className="land-btn primary small" data-tone="blue" onClick={join}>Join the waitlist</button>
        </div>
      </header>

      <main>
        <section className="land-hero hm" ref={hero} aria-labelledby="land-title">
          <CornerShapes />
          <div className="land-pitch">
            {/* Plain grey words with small tactile objects set between them, and a quiet italic line under. */}
            <h1 id="land-title" className="cp-hero ho-hero">
              <span className="ho-line"><Words text="Show me your" /> <Pop i={3}><Switch /></Pop> <Pop i={4}><CycleWord words={HERO_WORDS} className="ho-word-a" /></Pop></span>{' '}
              <span className="ho-line"><Words text="I’ll play it to" from={5} /> <Pop i={9}><Jelly /></Pop> <Pop i={10}><span className="ho-word ho-word-b"><ViewerCount /> viewers</span></Pop></span>{' '}
              <span className="ho-line"><Words text="and tell you which" from={11} /> <span className="ho-nb"><Words text="cut" from={15} /> <Pop i={16}><Clip /></Pop> <Words text="wins" from={17} /></span></span>
            </h1>
            <p className="ho-aside">and what to change, before it goes live.</p>
            <div className="land-ctas">
              <button type="button" className="land-btn primary" data-tone="blue" onClick={join}>Join the pilot waitlist<ArrowRight size={18} aria-hidden="true" /></button>
              <a className="land-btn" data-tone="orange" href="/demo"><PlayCircle size={18} aria-hidden="true" />View demo</a>
              <button type="button" className="land-btn" data-tone="mint" onClick={toSignIn}><LogIn size={18} aria-hidden="true" />Sign in</button>
            </div>
            <p className="land-note">No sign-in needed for the demo. Sign in if you’ve been invited to the pilot.</p>
            {/* The editors a result exports to, with Rewire's notes as timeline markers (see premiere.js). */}
            <div className="land-editors" aria-label="Exports to Adobe Premiere Pro, Adobe After Effects and DaVinci Resolve">
              <span className="land-editors-label">Export your analysis to</span>
              {EDITOR_MARKS.map(e => (
                <span key={e.name} className="land-editor" aria-hidden="true">
                  <img className="land-editor-mark" src={e.logo} alt="" width="24" height="24" />{e.name}
                </span>
              ))}
            </div>
          </div>

        </section>

        <section className="land-section" id="how" aria-labelledby="how-title">
          <h2 id="how-title" className="cp-label">How it works</h2>
          <Prose reveal className="cp-section">
            Upload <Chip icon={UploadCloud}>a video or audio file</Chip> up to <Chip icon={Timer} tail=",">3 minutes</Chip> or <Chip icon={ArrowLeftRight}>two cuts</Chip> to
            compare. Rewire predicts how strongly <Chip icon={Users}>200 to 1,000 simulated viewers</Chip> respond <Chip icon={Activity} tail=",">every second</Chip>{' '}
            and turns it into <Chip icon={Trophy} tail=",">a verdict</Chip> <Chip icon={TrendingDown}>the dips</Chip> and <Chip icon={Lightbulb} tail=".">fixes to try</Chip>{' '}
          </Prose>
        </section>

        <section className="land-section land-walk" id="walkthrough" aria-labelledby="walk-title">
          <h2 id="walk-title" className="cp-label">Walkthrough</h2>
          <p className="land-walk-lede">Sign in, drop in two cuts, get the verdict, and open the notes in your editor. The whole journey, end to end.</p>
          <WalkthroughVideo />
        </section>

        <LandingPreview />

        <section className="land-section" aria-labelledby="see-title">
          <h2 id="see-title" className="cp-label">What you get</h2>
          <Prose reveal className="cp-section">
            Every result comes with <Chip icon={Trophy} tail=",">a head-to-head verdict</Chip> <Chip icon={Activity} tail=",">attention by the second</Chip>{' '}
            all <Chip icon={PieChart} tail=",">4 age groups</Chip> <Chip icon={Sparkles}>8 drivers</Chip> of why it works, <Chip icon={MessageCircle}>an assistant</Chip> you
            can ask anything, and <Chip icon={Share2}>a share card</Chip> and <Chip icon={FileText}>a report</Chip> for the team.
          </Prose>
        </section>

        <section className="land-section" id="pricing" aria-labelledby="pricing-title">
          <h2 id="pricing-title" className="cp-label">Pricing</h2>
          <Prose reveal className="cp-section cp-pricing">
            Rewire is <Chip icon={Gift}>free</Chip> for pilot testers while we build it. Paid plans come later, priced
            in <Chip mark="₹">rupees</Chip> and <Chip mark="$" tail=".">dollars</Chip>{' '}
          </Prose>
          <ul className="land-plans">
            {PLANS.map(plan => (
              <li key={plan.id} className="land-plan" data-open={plan.badge ? true : undefined} aria-labelledby={`plan-${plan.id}`}>
                <div className="land-plan-head">
                  <h3 id={`plan-${plan.id}`}>{plan.name}</h3>
                  {plan.badge && <span className="land-plan-badge">{plan.badge}</span>}
                </div>
                <p className="land-plan-price"><strong>{plan.price}</strong><span>{plan.note}</span></p>
                <p className="land-plan-blurb">{plan.blurb}</p>
                <button type="button" className={`land-btn${plan.badge ? ' primary' : ''} land-plan-cta`} data-tone={{ pilot: 'blue', pro: 'orange', team: 'lime' }[plan.id] || 'purple'} onClick={join}>{plan.cta}</button>
                <ul className="land-plan-features">
                  {plan.features.map(f => <li key={f}><Check size={16} strokeWidth={2.25} aria-hidden="true" />{f}</li>)}
                </ul>
              </li>
            ))}
          </ul>
          <p className="land-plans-foot">Pilot testers hear about prices first, before anyone else.</p>
        </section>

        <div className="land-stage">
          <section className="land-pilot" aria-labelledby="pilot-title">
            <Peek className="land-pilot-peek" size={96} state="celebrating" intro={false} />
            <div>
              <h2 id="pilot-title" className="cp-label">Help shape Rewire</h2>
              <Prose reveal className="cp-pilot">
                We’re looking for <Chip icon={Palette} tail=",">creators</Chip> <Chip icon={Tag}>brands</Chip> and <Chip icon={Briefcase}>agencies</Chip> to
                test Rewire on real ads. Pilot testers get <Chip icon={KeyRound} tail=",">early access</Chip> <Chip icon={Coins}>test credits</Chip> and <Chip icon={Vote}>a say</Chip> in
                what we build next.
              </Prose>
            </div>
            <button type="button" className="land-btn primary" data-tone="purple" onClick={join}>Join the waitlist<ArrowRight size={18} aria-hidden="true" /></button>
          </section>
        </div>
      </main>

      <footer className="land-foot">
        <p>Rewire’s scores are predictions from a simulated audience, not measurements of real viewers. They’re best for comparing versions and finding what to fix.</p>
        <p className="land-foot-links"><a href="#pricing">Pricing</a><a href="/demo">Demo</a><button type="button" className="land-link-btn" onClick={toSignIn}>Sign in</button><button type="button" className="land-link-btn" onClick={join}>Join the waitlist</button></p>
      </footer>

      <Dialog.Root open={signingIn} onOpenChange={setSigningIn}>
        <Dialog.Portal>
          <Dialog.Backdrop className="share-backdrop" />
          <Dialog.Popup className="land-signin" aria-label="Sign in to Rewire">
            <Dialog.Close className="icon-btn land-signin-x" aria-label="Close"><X size={18} /></Dialog.Close>
            <Peek className="land-peek" size={96} state="idle" intro={false} />
            <div className="chat-auth-card"><SignInScreen /></div>
            <p className="land-side-foot">Not invited yet? <button type="button" className="land-link-btn strong" onClick={() => { setSigningIn(false); join(); }}>Join the pilot waitlist</button></p>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
      <PeekCorner />
      <WaitlistDialog open={joining} onOpenChange={setJoining} />
    </div>
  );
}
