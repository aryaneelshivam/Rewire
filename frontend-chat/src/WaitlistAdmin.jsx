import React, { useEffect, useMemo, useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { X, Search, Download, Copy, Check, Loader2, RefreshCw } from 'lucide-react';
import Peek from './Peek';
import { fetchWaitlist, waitlistCsv } from './api';

const ROLE_FILTERS = ['All', 'Creator', 'Brand or marketing team', 'Agency', 'Something else'];
const when = s => new Date(s * 1000).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' });
const ago = s => {
  const days = Math.floor((Date.now() / 1000 - s) / 86400);
  return days < 1 ? 'today' : days === 1 ? 'yesterday' : days < 30 ? `${days} days ago` : when(s);
};

/**
 * Admins only: everyone who has joined the pilot waitlist from the landing page, newest first, with a search, a
 * filter by what they are, and ways to take the list elsewhere (all emails to the clipboard, or a CSV file).
 */
export default function WaitlistAdmin({ open, onOpenChange }) {
  const [data, setData] = useState(null);      // { count, entries }
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('All');
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true); setError(null);
    fetchWaitlist().then(setData, e => setError(e.message)).finally(() => setLoading(false));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (open) load(); }, [open]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data?.entries ?? [])
      .filter(e => role === 'All' || e.role === role)
      .filter(e => !q || [e.email, e.name, e.company, e.note].some(v => v?.toLowerCase().includes(q)))
      .sort((a, b) => (b.joined ?? 0) - (a.joined ?? 0));
  }, [data, query, role]);
  const counts = useMemo(() => Object.fromEntries(ROLE_FILTERS.map(r => [r, r === 'All'
    ? (data?.entries.length ?? 0) : (data?.entries ?? []).filter(e => e.role === r).length])), [data]);
  const thisWeek = (data?.entries ?? []).filter(e => Date.now() / 1000 - (e.joined ?? 0) < 7 * 86400).length;

  const copyEmails = async () => {
    try {
      await navigator.clipboard.writeText(shown.map(e => e.email).join(', '));
      setCopied(true); setTimeout(() => setCopied(false), 1800);
    } catch { setError('Copying isn’t allowed here. Download the CSV instead.'); }
  };
  const download = async () => {
    setSaving(true);
    try {
      const url = URL.createObjectURL(await waitlistCsv());
      const a = document.createElement('a');
      const d = new Date();
      const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      a.href = url; a.download = `rewire-waitlist-${day}.csv`;
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) { setError(e.message); }
    setSaving(false);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="share-backdrop" />
        <Dialog.Popup className="wla-dialog">
          <header className="wla-head">
            <div>
              <Dialog.Title className="wla-title">Pilot waitlist</Dialog.Title>
              <Dialog.Description className="wla-sub">
                {data ? `${data.count} ${data.count === 1 ? 'person' : 'people'} · ${thisWeek} this week` : 'People who asked to test Rewire, from the landing page.'}
              </Dialog.Description>
            </div>
            <span className="wla-head-tools">
              <button type="button" className="icon-btn" onClick={load} disabled={loading} aria-label="Refresh the list" title="Refresh">
                <RefreshCw size={17} className={loading ? 'spin' : undefined} />
              </button>
              <Dialog.Close className="icon-btn" aria-label="Close"><X size={18} /></Dialog.Close>
            </span>
          </header>

          <div className="wla-tools">
            <label className="wla-search">
              <Search size={16} aria-hidden="true" />
              <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search name, email, company or note" aria-label="Search the waitlist" />
            </label>
            <span className="wla-actions">
              <button type="button" className="wl-btn" onClick={copyEmails} disabled={!shown.length}>
                {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}{copied ? 'Copied' : shown.length === (data?.count ?? 0) ? 'Copy all emails' : `Copy ${shown.length} email${shown.length === 1 ? '' : 's'}`}
              </button>
              <button type="button" className="wl-btn" onClick={download} disabled={!data?.count || saving}>
                {saving ? <Loader2 size={16} className="spin" aria-hidden="true" /> : <Download size={16} aria-hidden="true" />}CSV
              </button>
            </span>
          </div>
          <div className="wl-chips wla-filters" role="group" aria-label="Filter by role">
            {ROLE_FILTERS.map(r => (
              <button key={r} type="button" className="wl-chip" data-on={role === r || undefined} aria-pressed={role === r} onClick={() => setRole(r)}>
                {r}<span className="wla-count">{counts[r]}</span>
              </button>
            ))}
          </div>

          {error && <p className="wl-error" role="alert">{error}</p>}

          <div className="wla-body">
            {!data && loading && <p className="wla-empty"><Loader2 size={18} className="spin" aria-hidden="true" />Loading the list…</p>}
            {data && !data.count && (
              <div className="wla-empty">
                <Peek size={88} state="idle" intro={false} interactive={false} />
                <p>No one has joined yet. Sign-ups from the landing page will show up here.</p>
              </div>
            )}
            {data && data.count > 0 && !shown.length && <p className="wla-empty">No one matches that search.</p>}
            {shown.length > 0 && (
              <table className="wla-table">
                <thead>
                  <tr><th scope="col">Person</th><th scope="col">Company</th><th scope="col">Role</th><th scope="col">Makes</th><th scope="col">Note</th><th scope="col">Joined</th></tr>
                </thead>
                <tbody>
                  {shown.map(e => (
                    <tr key={e.email}>
                      <td data-label="Person">
                        <strong>{e.name || '—'}</strong>
                        <a href={`mailto:${e.email}`}>{e.email}</a>
                      </td>
                      <td data-label="Company">{e.company || '—'}</td>
                      <td data-label="Role">{e.role || '—'}</td>
                      <td data-label="Makes">{e.media || '—'}</td>
                      <td data-label="Note" className="wla-note">{e.note || '—'}</td>
                      <td data-label="Joined" title={e.joined ? new Date(e.joined * 1000).toLocaleString('en') : undefined}>{e.joined ? ago(e.joined) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
