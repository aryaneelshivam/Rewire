import React, { useState } from 'react';
import { ArrowRight, PlayCircle, UploadCloud, Users, Lightbulb, Trophy, Activity, PieChart, Sparkles, MessageCircle, Share2 } from 'lucide-react';
import SignInScreen from '@/auth/SignInScreen';
import Peek from './Peek';
import Mascot from './Mascot';
import WaitlistDialog from './WaitlistDialog';

const STEPS = [
  { icon: UploadCloud, title: 'Upload your ad', body: 'A video or audio file, up to 3 minutes. Add a second version to compare them head to head.' },
  { icon: Users, title: 'Rewire plays it to a simulated audience', body: 'Hundreds of simulated viewers in four age groups. Rewire predicts how strongly they respond, second by second.' },
  { icon: Lightbulb, title: 'See what to change', body: 'A verdict in plain words, the moments where attention sags, who it suits best, and specific fixes to try.' },
];
const FEATURES = [
  { icon: Trophy, title: 'Head-to-head verdict', body: 'Which version wins, by how much, and why.' },
  { icon: Activity, title: 'Attention, second by second', body: 'The hook, the dips and the best moment, synced to your video.' },
  { icon: PieChart, title: 'Who it lands with', body: 'Kids, Gen Z, Adults and 55+, each on their own line.' },
  { icon: Sparkles, title: 'Why it works', body: 'Eight drivers, from payoff and story to sound and urge to act.' },
  { icon: MessageCircle, title: 'Ask anything', body: 'An assistant that answers from every number in your analysis.' },
  { icon: Share2, title: 'Share and report', body: 'An image card for the team chat, and a printable report.' },
];

/**
 * The front door: what Rewire is, a way to join the pilot waitlist, the demo, and sign-in for people already
 * invited. Signed-out visitors land here.
 */
export default function Landing() {
  const [joining, setJoining] = useState(false);
  const join = () => setJoining(true);
  const toSignIn = () => document.getElementById('signin')?.scrollIntoView({ behavior: 'smooth', block: 'center' });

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
          <a href="/demo">Demo</a>
          <button type="button" className="land-link-btn" onClick={toSignIn}>Sign in</button>
        </nav>
        <button type="button" className="land-btn primary small" onClick={join}>Join the waitlist</button>
      </header>

      <main>
        <section className="land-hero" aria-labelledby="land-title">
          <div className="land-pitch">
            <h1 id="land-title">Know how your ad lands before it goes live.</h1>
            <p className="land-lede">
              Rewire plays your video or audio ad to a simulated audience and shows, second by second, where attention
              rises, where it drifts, who it suits and what to change. Compare two cuts and it tells you which one wins.
            </p>
            <div className="land-ctas">
              <button type="button" className="land-btn primary" onClick={join}>Join the pilot waitlist<ArrowRight size={18} aria-hidden="true" /></button>
              <a className="land-btn" href="/demo"><PlayCircle size={18} aria-hidden="true" />View demo</a>
            </div>
            <p className="land-note">No sign-in needed for the demo: a finished comparison, with a guided tour.</p>
          </div>

          <div className="land-side" id="signin">
            <Peek className="land-peek" size={118} state="idle" />
            <p className="land-side-label">Already invited?</p>
            <div className="chat-auth-card"><SignInScreen focusEmail={false} /></div>
            <p className="land-side-foot">Not invited yet? <button type="button" className="land-link-btn strong" onClick={join}>Join the pilot waitlist</button></p>
          </div>
        </section>

        <section className="land-section" id="how" aria-labelledby="how-title">
          <h2 id="how-title">How it works</h2>
          <ol className="land-steps">
            {STEPS.map((s, i) => {
              const Icon = s.icon;
              return (
                <li key={s.title} className="land-card">
                  <span className="land-step-num">{i + 1}</span>
                  <span className="land-icon"><Icon size={20} strokeWidth={1.75} aria-hidden="true" /></span>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="land-section" aria-labelledby="see-title">
          <h2 id="see-title">What you get</h2>
          <ul className="land-features">
            {FEATURES.map(f => {
              const Icon = f.icon;
              return (
                <li key={f.title} className="land-feature">
                  <span className="land-icon"><Icon size={18} strokeWidth={1.75} aria-hidden="true" /></span>
                  <div><h3>{f.title}</h3><p>{f.body}</p></div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="land-pilot" aria-labelledby="pilot-title">
          <Peek className="land-pilot-peek" size={96} state="celebrating" intro={false} />
          <div>
            <h2 id="pilot-title">Help shape Rewire</h2>
            <p>
              We’re looking for creators, brands and agencies to test Rewire on real ads and tell us what works.
              Pilot testers get early access, test credits for their own ads, and a say in what we build next.
            </p>
          </div>
          <button type="button" className="land-btn primary" onClick={join}>Join the waitlist<ArrowRight size={18} aria-hidden="true" /></button>
        </section>
      </main>

      <footer className="land-foot">
        <p>Rewire’s scores are predictions from a simulated audience, not measurements of real viewers. They’re best for comparing versions and finding what to fix.</p>
        <p className="land-foot-links"><a href="/demo">Demo</a><button type="button" className="land-link-btn" onClick={toSignIn}>Sign in</button><button type="button" className="land-link-btn" onClick={join}>Join the waitlist</button></p>
      </footer>

      <WaitlistDialog open={joining} onOpenChange={setJoining} />
    </div>
  );
}
