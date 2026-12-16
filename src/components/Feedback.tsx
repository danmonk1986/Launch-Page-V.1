import { useState, type FormEvent } from 'react';
import { Sheet, FormActions } from './Sheet';
import { DAY7_QUESTIONS, FEELINGS, FIT_CHOICES, HANGUPS, sendFeedback } from '../lib/feedback';

/**
 * V20-446 (Dan, Nov 20): the feedback form, Dan's three parts: HANGUP ⌄ · Your words · Feeling.
 * Used by the Feedback flag (any time) and by "How was setup?" (once, after the first setup).
 */
function FeedbackForm({ id, kind, page, setupSeconds, intro, onSent }: { id: string; kind: 'flag' | 'setup'; page: string; setupSeconds?: number | null; intro: string; onSent: () => void }) {
  const [hangup, setHangup] = useState('');
  const [words, setWords] = useState('');
  const [feeling, setFeeling] = useState<number | null>(null);
  const [state, setState] = useState<'idle' | 'sending' | 'error'>('idle');
  const [err, setErr] = useState('');
  const ready = !!hangup || !!words.trim() || feeling != null;
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready || state === 'sending') return;
    setState('sending');
    const problem = await sendFeedback({ kind, hangup: hangup || null, words, feeling, page, setupSeconds });
    if (problem) {
      setState('error');
      setErr(`That didn't send: ${problem}`);
      return;
    }
    onSent();
  };
  return (
    <form id={id} className="feedback-form" onSubmit={submit}>
      <FormActions formId={id} saveDisabled={!ready || state === 'sending'} />
      <p className="field-hint">{intro}</p>
      <label className="field">
        <span>Hangup</span>
        <select value={hangup} onChange={(e) => setHangup(e.target.value)}>
          <option value="">Pick one</option>
          {HANGUPS.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Your words</span>
        <textarea rows={4} maxLength={2000} value={words} placeholder="What happened, or what you'd change" onChange={(e) => setWords(e.target.value)} />
      </label>
      <div className="field">
        <span>Feeling</span>
        <div className="feedback-feelings" role="radiogroup" aria-label="Feeling">
          {FEELINGS.map((f) => (
            <button key={f.v} type="button" role="radio" aria-checked={feeling === f.v} className={`feedback-feeling${feeling === f.v ? ' is-on' : ''}`} title={f.label} aria-label={f.label} onClick={() => setFeeling(feeling === f.v ? null : f.v)}>
              <span aria-hidden="true">{f.face}</span>
            </button>
          ))}
        </div>
      </div>
      {state === 'error' && <p className="pw-bad" role="alert">{err}</p>}
      <div className="feedback-send">
        <button type="submit" className="btn" disabled={!ready || state === 'sending'}>
          {state === 'sending' ? 'Sending…' : 'Send'}
        </button>
      </div>
    </form>
  );
}

/** The Feedback flag on the right edge (a corner button on phones), for beta testers. */
export function FeedbackFlag({ page }: { page: string }) {
  const [open, setOpen] = useState(false);
  const [thanks, setThanks] = useState(false);
  return (
    <>
      <button type="button" className="feedback-flag" onClick={() => { setThanks(false); setOpen(true); }} aria-label="Send feedback" title="Send feedback">
        <svg className="feedback-flag-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 22V4M4 4h12l-2 4 2 4H4" />
        </svg>
        <span className="feedback-flag-word">Feedback</span>
      </button>
      <Sheet open={open} title={thanks ? 'Thank you' : 'Feedback'} onClose={() => setOpen(false)}>
        {thanks ? (
          <div className="feedback-thanks">
            <p>Got it. Dan @ STARDVST reads every one.</p>
            <button type="button" className="btn" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
        ) : (
          <>
            <FeedbackForm id="feedback-flag-form" kind="flag" page={page} intro="Tell Dan what tripped you up, what you'd change, or what you love. Pick any of the three." onSent={() => setThanks(true)} />
            {/* V20-549: stuck? The beta guide opens in a new tab. */}
            <p className="field-hint feedback-guide">
              Stuck on something?{' '}
              <a href="/guide" target="_blank" rel="noopener">
                Read the beta guide
              </a>
            </p>
          </>
        )}
      </Sheet>
    </>
  );
}

/** "How was setup?" once, right after a tester's first setup. Skip is always there. */
export function SetupFeedback({ setupSeconds, onDone }: { setupSeconds: number | null; onDone: () => void }) {
  const [thanks, setThanks] = useState(false);
  const mins = setupSeconds ? Math.max(1, Math.round(setupSeconds / 60)) : null;
  return (
    <Sheet open title={thanks ? 'Thank you' : 'How was setup?'} onClose={onDone}>
      {thanks ? (
        <div className="feedback-thanks">
          <p>Thanks. That helps make setup better for the next person.</p>
          <button type="button" className="btn" onClick={onDone}>
            To my Launch Page
          </button>
        </div>
      ) : (
        <>
          <FeedbackForm
            id="feedback-setup-form"
            kind="setup"
            page="setup"
            setupSeconds={setupSeconds}
            intro={`You're set up${mins ? ` (about ${mins} min)` : ''}. Before you go: what was your hangup, if any?`}
            onSent={() => setThanks(true)}
          />
          <div className="feedback-skip">
            <button type="button" className="link-btn" onClick={onDone}>
              Skip
            </button>
          </div>
        </>
      )}
    </Sheet>
  );
}

/**
 * V20-550 (Dan, Dec 16): the check-ins that fill the beta gates without Dan in the room.
 * Day 7: five questions a week after setup. Day 14: the fit question ("How would you feel if you could no longer use
 * L4UNCH P4GE?"), the 40% "very disappointed" gate. Answers land in `feedback` (kind day7 / day14, `answers`) and show
 * by tester in ⚙ › Beta Testers. Later hides it until tomorrow; it never blocks the app.
 */
export function CheckIn({ day, preview, onDone, onLater }: { day: 7 | 14; preview?: boolean; onDone: () => void; onLater: () => void }) {
  const [a, setA] = useState<Record<string, string>>({});
  const [state, setState] = useState<'idle' | 'sending' | 'error' | 'thanks'>('idle');
  const [err, setErr] = useState('');
  const set = (k: string, v: string) => setA((x) => ({ ...x, [k]: v }));
  const ready = day === 14 ? !!a.fit : DAY7_QUESTIONS.some((q) => (a[q.k] ?? '').trim()) || !!a.launched;
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready || state === 'sending') return;
    setState('sending');
    const clean = Object.fromEntries(Object.entries(a).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v));
    const words =
      day === 14
        ? clean.why || ''
        : DAY7_QUESTIONS.map((q) => {
            const v = q.k === 'launch' ? [clean.launched ? (clean.launched === 'yes' ? 'Yes.' : 'No.') : '', clean.launch ?? ''].filter(Boolean).join(' ') : clean[q.k];
            return v ? `${q.q}\n${v}` : '';
          })
            .filter(Boolean)
            .join('\n\n');
    const hangup = day === 14 ? FIT_CHOICES.find((c) => c.v === clean.fit)?.label ?? null : 'Day 7 check-in';
    const problem = await sendFeedback({ kind: day === 7 ? 'day7' : 'day14', hangup, words, feeling: null, page: preview ? 'preview' : 'checkin', answers: clean });
    if (problem) {
      setState('error');
      setErr(`That didn't send: ${problem}`);
      return;
    }
    setState('thanks');
  };
  const id = `checkin-${day}`;
  return (
    <Sheet open title={state === 'thanks' ? 'Thank you' : day === 7 ? 'Your first week' : 'Two weeks in'} onClose={state === 'thanks' ? onDone : onLater}>
      {state === 'thanks' ? (
        <div className="feedback-thanks">
          <p>{day === 7 ? 'Thanks. Dan reads every answer, and it shapes what gets built next.' : 'Thanks. That one answer tells Dan more than anything else in the beta.'}</p>
          <button type="button" className="btn" onClick={onDone}>
            Back to my Launch Page
          </button>
        </div>
      ) : (
        <form id={id} className="feedback-form checkin-form" onSubmit={submit}>
          <FormActions formId={id} saveDisabled={!ready || state === 'sending'} />
          {day === 7 ? (
            <>
              <p className="field-hint">You've had L4UNCH P4GE for a week. Five quick questions; answer any you like, short is fine.</p>
              {DAY7_QUESTIONS.map((q, i) => (
                <label key={q.k} className="field">
                  <span>
                    {i + 1}. {q.q}
                  </span>
                  {q.k === 'launch' && (
                    <span className="checkin-yesno" role="radiogroup" aria-label="Finished a timed launch?">
                      {(['yes', 'no'] as const).map((v) => (
                        <button key={v} type="button" role="radio" aria-checked={a.launched === v} className={`checkin-pill${a.launched === v ? ' is-on' : ''}`} onClick={() => set('launched', a.launched === v ? '' : v)}>
                          {v === 'yes' ? 'Yes' : 'No'}
                        </button>
                      ))}
                    </span>
                  )}
                  <textarea rows={2} maxLength={1000} value={a[q.k] ?? ''} placeholder={q.k === 'launch' ? 'What was it for?' : ''} onChange={(e) => set(q.k, e.target.value)} />
                </label>
              ))}
            </>
          ) : (
            <>
              <p className="field-hint">One question, two weeks in.</p>
              <div className="field">
                <span>How would you feel if you could no longer use L4UNCH P4GE?</span>
                <div className="checkin-fit" role="radiogroup" aria-label="How would you feel if you could no longer use L4UNCH P4GE?">
                  {FIT_CHOICES.map((c) => (
                    <button key={c.v} type="button" role="radio" aria-checked={a.fit === c.v} className={`checkin-pill${a.fit === c.v ? ' is-on' : ''}`} onClick={() => set('fit', c.v)}>
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
              <label className="field">
                <span>What's the main reason? (optional)</span>
                <textarea rows={3} maxLength={1000} value={a.why ?? ''} onChange={(e) => set('why', e.target.value)} />
              </label>
            </>
          )}
          {state === 'error' && <p className="pw-bad" role="alert">{err}</p>}
          <div className="feedback-send">
            <button type="submit" className="btn" disabled={!ready || state === 'sending'}>
              {state === 'sending' ? 'Sending…' : 'Send'}
            </button>
          </div>
          <div className="feedback-skip">
            <button type="button" className="link-btn" onClick={onLater}>
              Later
            </button>
          </div>
        </form>
      )}
    </Sheet>
  );
}
