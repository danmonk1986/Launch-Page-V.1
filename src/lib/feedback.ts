/**
 * V20-446 (Dan, Nov 20): beta feedback. Testers send it from the Feedback flag (any time) or the "How was setup?"
 * form (once, after their first setup). It lands in the `feedback` table (0076): testers can only add; only the admin
 * reads it, in ⚙ › Beta Testers › Feedback, and a morning check files new items into the bug log.
 */
import { supabase } from './supabase';

export const HANGUPS = ['Something broke', 'Confusing', 'Too slow', 'Missing something', 'An idea', 'Just love it'] as const;
export type Hangup = (typeof HANGUPS)[number];
/** Feeling, 1 to 5. */
export const FEELINGS = [
  { v: 1, face: '🤬', label: 'Angry' },
  { v: 2, face: '😬', label: 'Yikes' },
  { v: 3, face: '😐', label: 'Okay' },
  { v: 4, face: '🙂', label: 'Good' },
  { v: 5, face: '🥰', label: 'Smitten' }
] as const;

declare const __BUILD__: string;

function device() {
  const ua = navigator.userAgent;
  const phone = /iPhone|Android.+Mobile|Windows Phone/i.test(ua);
  const tablet = !phone && /iPad|Android|Tablet/i.test(ua);
  const browser = /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Other';
  return {
    type: phone ? 'phone' : tablet ? 'tablet' : 'computer',
    browser,
    screen: `${window.innerWidth}×${window.innerHeight}`,
    ua
  };
}

export type FeedbackKind = 'flag' | 'setup' | 'day7' | 'day14';

export async function sendFeedback(f: { kind: FeedbackKind; hangup: string | null; words: string; feeling: number | null; page: string; setupSeconds?: number | null; answers?: Record<string, string> | null }): Promise<string | null> {
  if (!supabase) return 'No connection right now.';
  let build = '';
  try {
    build = __BUILD__;
  } catch {
    build = '';
  }
  const { error } = await supabase.from('feedback').insert({
    kind: f.kind,
    hangup: f.hangup,
    words: f.words.trim() || null,
    feeling: f.feeling,
    page: f.page,
    device: device(),
    app_build: build || null,
    setup_seconds: f.setupSeconds ?? null,
    // V20-550: the day-7 / day-14 check-ins keep their answers here (0078).
    answers: f.answers ?? null
  });
  return error ? error.message : null;
}

/** V20-550 (Dan, Dec 16): the day-7 check-in, five questions a week after setup. */
export const DAY7_QUESTIONS = [
  { k: 'setup', q: 'Setup: how did it go, and where did you get stuck, if anywhere?' },
  { k: 'launch', q: 'Did you make and finish a timed launch this week? What was it for?' },
  { k: 'confusing', q: 'What confused you?' },
  { k: 'unopened', q: 'What did you never open, and why?' },
  { k: 'change', q: 'If you could change one thing, what would it be?' }
] as const;

/** V20-550: the day-14 fit question (the 40% "very disappointed" gate). */
export const FIT_CHOICES = [
  { v: 'very', label: 'Very disappointed' },
  { v: 'somewhat', label: 'Somewhat disappointed' },
  { v: 'not', label: 'Not disappointed' }
] as const;

/** Whole days from an ISO time to now. */
export const daysSince = (iso?: string) => (iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000) : -1);
