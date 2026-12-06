import React, { useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { ArrowRight, PlayCircle, LogIn, X, UploadCloud, Users, Lightbulb, Trophy, Activity, PieChart, Sparkles, MessageCircle, Share2, Check,
  Film, Wrench, Timer, ArrowLeftRight, TrendingDown, FileText, Gift, Palette, Tag, Briefcase, KeyRound, Coins, Vote } from 'lucide-react';
import SignInScreen from '@/auth/SignInScreen';
import Peek from './Peek';
import Mascot from './Mascot';
import WaitlistDialog from './WaitlistDialog';
import LandingPreview from './LandingPreview';
import ViewerCount from './ViewerCount';
import { Prose, Chip, Ink, Avatar } from './ChipProse';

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
 * The front door: what Rewire is, a way to join the pilot waitlist, the demo, and sign-in for people already
 * invited. Signed-out visitors land here.
 */
export default function Landing() {
  const [joining, setJoining] = useState(false);
  const join = () => setJoining(true);
  const [signingIn, setSigningIn] = useState(false);
  const toSignIn = () => setSigningIn(true);

  return (
    <div className="land">
      <aside className="land-announce" aria-label="Announcement">
        <span className="land-announce-dot" aria-hidden="true" />
        <span>Private beta · now inviting pilot testers</span>
        <button type="button" className="land-announce-link" onClick={join}>Join the waitlist<ArrowRight size={14} aria-hidden="true" /></button>
      </aside>
      <header className="land-nav">
        <a className="land-brand" href="/" aria-label="Rewire home"><Mascot mood="idle" size={28} />rewire</a>
        <nav className="land-links" aria-label="Rewire">
          <a href="#how">How it works</a>
          <a href="#preview">Preview</a>
          <a href="#pricing">Pricing</a>
          <a href="/demo">Demo</a>
        </nav>
        <div className="land-nav-ctas">
          <button type="button" className="land-btn small" onClick={toSignIn}><LogIn size={15} aria-hidden="true" />Sign in</button>
          <button type="button" className="land-btn primary small" onClick={join}>Join the waitlist</button>
        </div>
      </header>

      <main>
        <section className="land-hero" aria-labelledby="land-title">
          <div className="land-pitch">
            <Prose as="h1" id="land-title" className="cp-hero">
              Hi, I’m <Ink><Avatar><Mascot mood="happy" size={40} /></Avatar>Peek.</Ink> Show me <Chip icon={Film}>your ad</Chip> and
              I’ll play it to <Chip icon={Users}><ViewerCount /> viewers</Chip> across <Chip icon={PieChart} tail=".">4 age groups</Chip> You’ll
              see <Chip icon={Activity}>attention</Chip> second by second, <Chip icon={Trophy}>which cut wins</Chip> and <Chip icon={Wrench} tail=",">what to change</Chip>{' '}
              before it goes live.
            </Prose>
            <div className="land-ctas">
              <button type="button" className="land-btn primary" onClick={join}>Join the pilot waitlist<ArrowRight size={18} aria-hidden="true" /></button>
              <a className="land-btn" href="/demo"><PlayCircle size={18} aria-hidden="true" />View demo</a>
              <button type="button" className="land-btn" onClick={toSignIn}><LogIn size={18} aria-hidden="true" />Sign in</button>
            </div>
            <p className="land-note">No sign-in needed for the demo. Sign in if you’ve been invited to the pilot.</p>
          </div>

        </section>

        <section className="land-section" id="how" aria-labelledby="how-title">
          <h2 id="how-title" className="cp-label">How it works</h2>
          <Prose className="cp-section">
            Upload <Chip icon={UploadCloud}>a video or audio file</Chip> up to <Chip icon={Timer} tail=",">3 minutes</Chip> or <Chip icon={ArrowLeftRight}>two cuts</Chip> to
            compare. Rewire predicts how strongly <Chip icon={Users}>200 to 1,000 simulated viewers</Chip> respond <Chip icon={Activity} tail=",">every second</Chip>{' '}
            and turns it into <Chip icon={Trophy} tail=",">a verdict</Chip> <Chip icon={TrendingDown}>the dips</Chip> and <Chip icon={Lightbulb} tail=".">fixes to try</Chip>{' '}
          </Prose>
        </section>

        <LandingPreview />

        <section className="land-section" aria-labelledby="see-title">
          <h2 id="see-title" className="cp-label">What you get</h2>
          <Prose className="cp-section">
            Every result comes with <Chip icon={Trophy} tail=",">a head-to-head verdict</Chip> <Chip icon={Activity} tail=",">attention by the second</Chip>{' '}
            all <Chip icon={PieChart} tail=",">4 age groups</Chip> <Chip icon={Sparkles}>8 drivers</Chip> of why it works, <Chip icon={MessageCircle}>an assistant</Chip> you
            can ask anything, and <Chip icon={Share2}>a share card</Chip> and <Chip icon={FileText}>a report</Chip> for the team.
          </Prose>
        </section>

        <section className="land-section" id="pricing" aria-labelledby="pricing-title">
          <h2 id="pricing-title" className="cp-label">Pricing</h2>
          <Prose className="cp-section cp-pricing">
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
                <button type="button" className={`land-btn${plan.badge ? ' primary' : ''} land-plan-cta`} onClick={join}>{plan.cta}</button>
                <ul className="land-plan-features">
                  {plan.features.map(f => <li key={f}><Check size={16} strokeWidth={2.25} aria-hidden="true" />{f}</li>)}
                </ul>
              </li>
            ))}
          </ul>
          <p className="land-plans-foot">Pilot testers hear about prices first, before anyone else.</p>
        </section>

        <section className="land-pilot" aria-labelledby="pilot-title">
          <Peek className="land-pilot-peek" size={96} state="celebrating" intro={false} />
          <div>
            <h2 id="pilot-title" className="cp-label">Help shape Rewire</h2>
            <Prose className="cp-pilot">
              We’re looking for <Chip icon={Palette} tail=",">creators</Chip> <Chip icon={Tag}>brands</Chip> and <Chip icon={Briefcase}>agencies</Chip> to
              test Rewire on real ads. Pilot testers get <Chip icon={KeyRound} tail=",">early access</Chip> <Chip icon={Coins}>test credits</Chip> and <Chip icon={Vote}>a say</Chip> in
              what we build next.
            </Prose>
          </div>
          <button type="button" className="land-btn primary" onClick={join}>Join the waitlist<ArrowRight size={18} aria-hidden="true" /></button>
        </section>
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
      <WaitlistDialog open={joining} onOpenChange={setJoining} />
    </div>
  );
}
