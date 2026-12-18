import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { createSupportTicket } from '../services/dbService';

export function HelpSupportPage() {
  const { user } = useAuth();
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setError('Please sign in to submit a support request.');
      return;
    }
    if (subject.trim().length < 3) {
      setError('Please enter a subject of at least 3 characters.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Please describe your issue in at least 10 characters.');
      return;
    }
    setBusy(true);
    setError('');
    setStatus('');
    try {
      const ticketId = await createSupportTicket(user.uid, subject.trim(), message.trim());
      setSubject('');
      setMessage('');
      setStatus(`Support request saved (Reference: ${ticketId.slice(0, 8)}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit request.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={user ? 'text-on-surface' : 'min-h-screen bg-void text-on-surface'}>
      {!user && (
        <header className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between border-b border-outline-variant/60">
          <Link to="/" className="font-headline text-xl">
            NEXORA AI
          </Link>
          <Link to="/login" className="text-sm text-cyan hover:underline">
            Sign in
          </Link>
        </header>
      )}
      <div className={user ? 'max-w-3xl space-y-6' : 'max-w-3xl mx-auto px-6 py-8 space-y-6'}>
        <div className="space-y-1">
          <h1 className="font-headline text-3xl">Help & Support</h1>
          <p className="text-sm text-on-surface-variant">Common questions and direct support requests.</p>
        </div>

        <section className="surface-card rounded-2xl p-6 space-y-4">
          <h2 className="font-semibold text-base">Frequently asked questions</h2>
          <div className="space-y-3 text-sm text-on-surface-variant leading-relaxed">
            <div>
              <p className="font-medium text-on-surface">How does NEXORA AI connect to Gemini?</p>
              <p>All AI prompts and attachments are routed through authenticated server-side API endpoints using the official @google/genai SDK and server-only GEMINI_API_KEY configuration.</p>
            </div>
            <div>
              <p className="font-medium text-on-surface">Who can access my chats and uploaded files?</p>
              <p>Firestore and Storage security rules restrict every document and upload strictly to your authenticated user account.</p>
            </div>
            <div>
              <p className="font-medium text-on-surface">How can I verify Gemini connectivity?</p>
              <p>Open Settings and click "Test Gemini connection" to execute a live authenticated check.</p>
            </div>
          </div>
        </section>

        <form onSubmit={handleSubmit} className="surface-card rounded-2xl p-6 space-y-4">
          <h2 className="font-semibold text-base">Submit a support request</h2>
          {status && <div className="p-3 rounded-xl bg-success/15 border border-success/40 text-success text-sm">{status}</div>}
          {error && <div className="p-3 rounded-xl bg-error/12 border border-error/40 text-error text-sm">{error}</div>}
          <div className="space-y-1">
            <label htmlFor="support-subject" className="text-xs text-on-surface-variant">
              Subject
            </label>
            <input
              id="support-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Briefly describe the topic"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-low border border-outline-variant text-sm text-on-surface focus:border-cyan focus:outline-none"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="support-message" className="text-xs text-on-surface-variant">
              Details
            </label>
            <textarea
              id="support-message"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Share what happened and what you expected..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-low border border-outline-variant text-sm text-on-surface focus:border-cyan focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="px-5 py-2.5 rounded-xl neon-gradient text-white text-sm font-semibold disabled:opacity-60"
          >
            {busy ? 'Submitting...' : 'Submit request'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-void text-on-surface">
      <header className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between border-b border-outline-variant/60">
        <Link to="/" className="font-headline text-xl">
          NEXORA AI
        </Link>
        <Link to="/login" className="text-sm text-cyan hover:underline">
          Sign in
        </Link>
      </header>
      <main className="max-w-3xl mx-auto px-6 py-12 space-y-6">
        <h1 className="font-headline text-3xl">Privacy Policy</h1>
        <div className="surface-card rounded-2xl p-6 space-y-4 text-sm text-on-surface-variant leading-relaxed">
          <p>
            NEXORA AI collects only the account details provided through Firebase Authentication (such as your name, email address, and profile avatar) alongside conversations, projects, preferences, and files you choose to save.
          </p>
          <p>
            Prompts and attachments submitted to AI tools are transmitted to our authenticated server and processed by the Google Gemini API. Server-side requests disable persistent API storage by default.
          </p>
          <p>
            You may disable history saving or permanently delete your account and stored data at any time from Settings.
          </p>
        </div>
      </main>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="min-h-screen bg-void text-on-surface">
      <header className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between border-b border-outline-variant/60">
        <Link to="/" className="font-headline text-xl">
          NEXORA AI
        </Link>
        <Link to="/login" className="text-sm text-cyan hover:underline">
          Sign in
        </Link>
      </header>
      <main className="max-w-3xl mx-auto px-6 py-12 space-y-6">
        <h1 className="font-headline text-3xl">Terms & Conditions</h1>
        <div className="surface-card rounded-2xl p-6 space-y-4 text-sm text-on-surface-variant leading-relaxed">
          <p>
            You retain ownership of the prompts, documents, and code you submit to NEXORA AI. Do not upload unlawful content or attempt to bypass rate limits or access another user&apos;s workspace.
          </p>
          <p>
            AI-generated outputs may contain errors or omissions. Always review and verify generated code, math, and technical summaries before relying on them in production or safety-critical systems.
          </p>
          <p>
            Plan tiers represent daily usage limits. No billing charges are collected unless a payment processor is explicitly configured.
          </p>
        </div>
      </main>
    </div>
  );
}
