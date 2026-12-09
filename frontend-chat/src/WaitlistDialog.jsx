import React, { useEffect, useRef, useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { X, Loader2, ArrowRight } from 'lucide-react';
import Peek from './Peek';
import { joinWaitlist } from './api';

const ROLES = [['creator', 'Creator'], ['brand', 'Brand or marketing team'], ['agency', 'Agency'], ['other', 'Something else']];
const MEDIA = [['video', 'Video'], ['audio', 'Audio'], ['both', 'Both']];
const EMPTY = { email: '', name: '', company: '', role: '', media: '', note: '', website: '' };

/** A row of choices, one of which can be picked (or none): a radio group drawn as chips. */
function Choices({ label, name, options, value, onChange }) {
  return (
    <fieldset className="wl-choices">
      <legend>{label}</legend>
      <div className="wl-chips">
        {options.map(([v, text]) => (
          <label key={v} className="wl-chip" data-on={value === v || undefined}>
            <input type="radio" name={name} value={v} checked={value === v} onChange={() => onChange(v)} />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * Joining the pilot waitlist: a short form (only the email is required) with Peek, who listens while you type and
 * cheers when you're on the list. Sent to the backend's /api/waitlist; no account needed.
 */
export default function WaitlistDialog({ open, onOpenChange }) {
  const [form, setForm] = useState(EMPTY);
  const [state, setState] = useState('form');   // form | sending | done
  const [error, setError] = useState(null);
  const email = useRef(null);
  const set = key => e => setForm(f => ({ ...f, [key]: typeof e === 'string' ? e : e.target.value }));

  useEffect(() => {
    if (!open) return undefined;
    // A fresh form each time it opens, unless the last one is still being sent.
    setState(s => (s === 'sending' ? s : 'form'));
    setError(null);
    return undefined;
  }, [open]);

  const submit = async e => {
    e.preventDefault();
    if (state === 'sending') return;
    setError(null);
    setState('sending');
    try {
      await joinWaitlist(form);
      setState('done');
    } catch (err) {
      setError(err.message || 'That didn’t go through. Try again.');
      setState('form');
      email.current?.focus();
    }
  };
  const mood = state === 'done' ? 'celebrating' : state === 'sending' ? 'thinking' : error ? 'sad' : form.email ? 'listening' : 'idle';

  return (
    <Dialog.Root open={open} onOpenChange={o => { onOpenChange(o); if (!o && state === 'done') { setForm(EMPTY); } }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="share-backdrop" />
        <Dialog.Popup className="wl-dialog" initialFocus={email}>
          <header className="wl-head">
            <Peek className="wl-peek" size={76} state={mood} intro={false} interactive={false} floor={0.5} />
            <div>
              <Dialog.Title className="wl-title">{state === 'done' ? 'You’re on the list!' : 'Become a pilot tester'}</Dialog.Title>
              <Dialog.Description className="wl-lede">
                {state === 'done'
                  ? `We’ll email ${form.email} when a pilot spot opens.`
                  : 'Rewire is invite-only while we test it. Tell us a little about you, and we’ll be in touch when a pilot spot opens.'}
              </Dialog.Description>
            </div>
            <Dialog.Close className="icon-btn wl-x" aria-label="Close"><X size={18} /></Dialog.Close>
          </header>

          {state === 'done' ? (
            <div className="wl-done">
              <p>While you wait, the demo shows a finished analysis, with me as your guide.</p>
              <div className="wl-actions">
                <Dialog.Close className="wl-btn" data-tone="lime">Close</Dialog.Close>
                <a className="wl-btn primary" data-tone="orange" href="/demo">View demo<ArrowRight size={16} aria-hidden="true" /></a>
              </div>
            </div>
          ) : (
            <form className="wl-form" onSubmit={submit}>
              <label className="wl-field">
                <span>Work email <em>required</em></span>
                <input ref={email} type="email" required autoComplete="email" inputMode="email" maxLength={254}
                  value={form.email} onChange={set('email')} placeholder="you@company.com" />
              </label>
              <div className="wl-pair">
                <label className="wl-field">
                  <span>Name</span>
                  <input type="text" autoComplete="name" maxLength={80} value={form.name} onChange={set('name')} />
                </label>
                <label className="wl-field">
                  <span>Company or brand</span>
                  <input type="text" autoComplete="organization" maxLength={120} value={form.company} onChange={set('company')} />
                </label>
              </div>
              <Choices label="You are" name="role" options={ROLES} value={form.role} onChange={set('role')} />
              <Choices label="You make" name="media" options={MEDIA} value={form.media} onChange={set('media')} />
              <label className="wl-field">
                <span>Anything we should know?</span>
                <textarea rows={2} maxLength={600} value={form.note} onChange={set('note')}
                  placeholder="What you’d test, how many ads you make a month…" />
              </label>
              {/* For bots only: people never see this field, so anything typed in it marks the form as spam. */}
              <input className="wl-trap" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true"
                value={form.website} onChange={set('website')} />
              {error && <p className="wl-error" role="alert">{error}</p>}
              <p className="wl-fine">We’ll only use this to contact you about the pilot.</p>
              <button type="submit" className="wl-btn primary wl-submit" data-tone="blue" disabled={state === 'sending'}>
                {state === 'sending' ? <><Loader2 size={16} className="spin" aria-hidden="true" />Joining…</> : 'Join the waitlist'}
              </button>
            </form>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
