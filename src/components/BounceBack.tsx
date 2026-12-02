import { useEffect, useMemo, useState } from 'react';
import { Sheet } from './Sheet';
import { loadCached } from '../lib/gcalCache';
import type { CalEvent } from '../lib/events';
import type { Launch } from '../lib/rockets';
import type { Task } from '../lib/tasks';
import { toMinutes } from '../lib/routines';
import { hhmm12 } from '../lib/schedule';
import { BOUNCE_MIN, DEFAULT_BOUNCE, planBounce, type BounceItem, type BounceKind, type BounceOptions, type BouncePlaced, type BounceRepeat } from '../lib/bounceBack';

/**
 * BURN OUT BOUNCE BACK (Dan, Dec 1): a floating button in the header, only once 3 or more things have slipped
 * (missed timed launches, overdue tasks and steps, Planner decisions). It opens one sheet that re-fits them all.
 */
export function BounceButton({ count, onOpen }: { count: number; onOpen: () => void }) {
  if (count < BOUNCE_MIN) return null;
  return (
    <button type="button" className="bounce-fab" onClick={onOpen} title={`${count} things slipped. Re-fit them into open time in one go.`} aria-label={`Bounce back: ${count} missed or overdue`}>
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5" />
      </svg>
      <span>Bounce back</span>
      <b className="bounce-count">{count}</b>
    </button>
  );
}

const KIND: Record<BounceKind, string> = { launch: 'Launch', task: 'Task', step: 'Step', decision: 'Planner' };
const CAPS = [4, 5, 6, 8];
const fmtDay = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('en-CA', { weekday: 'short', month: 'short', day: 'numeric' });
const fmtShort = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' });

export function BounceSheet(p: {
  open: boolean;
  onClose: () => void;
  items: BounceItem[];
  repeats: BounceRepeat[];
  launches: Launch[];
  tasks: Task[];
  events: CalEvent[];
  userId: string | null;
  now: Date;
  offDays: string[];
  onApply: (placed: BouncePlaced[], clear: BounceRepeat[]) => Promise<void>;
}) {
  const [opt, setOpt] = useState<BounceOptions>(DEFAULT_BOUNCE);
  const [skip, setSkip] = useState<Set<string>>(new Set());
  const [clearRepeats, setClearRepeats] = useState(true);
  const [gEvents, setGEvents] = useState<CalEvent[]>([]);
  const [busy, setBusy] = useState(false);

  // Google events are kept by the week calendar; read the same copy so timed ones count as taken.
  useEffect(() => {
    if (!p.open) return;
    let live = true;
    loadCached(p.userId)
      .then((list) => live && setGEvents(list))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [p.open, p.userId]);

  const picked = useMemo(() => p.items.filter((i) => !skip.has(i.key)), [p.items, skip]);
  const plan = useMemo(
    () => planBounce(picked, { launches: p.launches, tasks: p.tasks, events: [...p.events, ...gEvents], now: p.now, offDays: p.offDays }, opt),
    // p.now ticks every minute; the plan only needs the day and the quarter hour.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [picked, p.launches, p.tasks, p.events, gEvents, p.offDays, opt, Math.floor(p.now.getTime() / 900_000)]
  );
  const skipped = p.items.filter((i) => skip.has(i.key));
  const days = [...new Set(plan.placed.map((x) => x.day))];
  const toggle = (key: string) =>
    setSkip((s) => {
      const n = new Set(s);
      if (n.has(key)) n.delete(key);
      else n.add(key);
      return n;
    });
  const count = plan.placed.length + (clearRepeats ? p.repeats.length : 0);

  const row = (it: BounceItem, x?: BouncePlaced) => {
    const on = !skip.has(it.key);
    return (
      <li key={it.key} className={`bounce-row${on ? '' : ' is-off'}`}>
        <label>
          <input type="checkbox" checked={on} onChange={() => toggle(it.key)} />
          <span className="bounce-time">{x?.at ? hhmm12(toMinutes(x.at)) : x ? 'Any time' : ''}</span>
          <span className="bounce-name">
            {it.title}
            {it.parent && <small> · {it.parent}</small>}
          </span>
          <span className="bounce-meta">
            <em className={`bounce-kind is-${it.kind}`}>{KIND[it.kind]}</em>
            {it.minutes ? `${it.minutes} min · ` : ''}was {fmtShort(it.from)}
            {it.atTime && it.minutes ? ` ${hhmm12(toMinutes(it.atTime))}` : ''}
          </span>
        </label>
      </li>
    );
  };

  return (
    <Sheet open={p.open} title="Bounce back" onClose={p.onClose} wide>
      <div className="bounce">
        <p className="bounce-lede">
          {p.items.length + p.repeats.length} things slipped. They go back into open time, one pass, without stacking on your launches, timed tasks or calendar.
        </p>
        <div className="bounce-opts">
          <div className="bounce-seg" role="group" aria-label="Start">
            {(['today', 'tomorrow'] as const).map((s) => (
              <button key={s} type="button" className={opt.start === s ? 'is-on' : ''} aria-pressed={opt.start === s} onClick={() => setOpt({ ...opt, start: s })}>
                From {s}
              </button>
            ))}
          </div>
          <div className="bounce-seg" role="group" aria-label="Most blocked hours a day">
            {CAPS.map((h) => (
              <button key={h} type="button" className={opt.capMin === h * 60 ? 'is-on' : ''} aria-pressed={opt.capMin === h * 60} onClick={() => setOpt({ ...opt, capMin: h * 60 })}>
                {h}h
              </button>
            ))}
            <span className="bounce-seg-note">a day max</span>
          </div>
        </div>

        <ul className="bounce-list">
          {days.map((d) => {
            const here = plan.placed.filter((x) => x.day === d);
            const mins = here.reduce((n, x) => n + (x.minutes ?? 0), 0);
            return (
              <li key={d} className="bounce-day">
                <div className="timed-day">
                  <span className="timed-day-date">{fmtDay(d)}</span>
                  <span className="timed-day-line" aria-hidden="true" />
                  <span className="bounce-day-load">{mins ? `+${Math.round((mins / 60) * 10) / 10}h` : ''}</span>
                </div>
                <ul>{here.map((x) => row(x, x))}</ul>
              </li>
            );
          })}
          {plan.unplaced.length > 0 && (
            <li className="bounce-day">
              <div className="timed-day">
                <span className="timed-day-date">No room in the next 4 weeks</span>
                <span className="timed-day-line" aria-hidden="true" />
              </div>
              <ul>{plan.unplaced.map((x) => row(x))}</ul>
            </li>
          )}
          {skipped.length > 0 && (
            <li className="bounce-day">
              <div className="timed-day">
                <span className="timed-day-date">Left as they are</span>
                <span className="timed-day-line" aria-hidden="true" />
              </div>
              <ul>{skipped.map((x) => row(x))}</ul>
            </li>
          )}
        </ul>

        {p.repeats.length > 0 && (
          <label className="bounce-repeats">
            <input type="checkbox" checked={clearRepeats} onChange={(e) => setClearRepeats(e.target.checked)} />
            <span>
              Clear {p.repeats.length} missed run{p.repeats.length === 1 ? '' : 's'} of repeating launches (they come round again):{' '}
              <small>{[...new Set(p.repeats.map((r) => r.launch.title))].join(' · ')}</small>
            </span>
          </label>
        )}

        <div className="sheet-actions">
          <button type="button" className="btn btn-quiet" onClick={p.onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn"
            disabled={busy || count === 0}
            onClick={async () => {
              setBusy(true);
              try {
                await p.onApply(plan.placed, clearRepeats ? p.repeats : []);
                setSkip(new Set());
                p.onClose();
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? 'Moving…' : `Bounce back ${count}`}
          </button>
        </div>
      </div>
    </Sheet>
  );
}
