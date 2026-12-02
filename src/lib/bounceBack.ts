import { happensOn, isoDate, missedRuns, type Launch, type LaunchLog } from './rockets';
import { toMinutes } from './routines';
import { isRecurring, taskName, type Task } from './tasks';
import type { Decision } from './decisions';
import type { CalEvent } from './events';

/**
 * BURN OUT BOUNCE BACK (Dan, Dec 1): coming back after a few lost days, everything that slipped (missed timed
 * launches, overdue tasks and steps, Planner decisions past their decide-by) is re-fitted in one go instead of
 * one at a time. It keeps each block's own time where that's free, never lands on top of another launch, a timed
 * task or a timed calendar event, skips off days, and holds each day to a cap so the comeback isn't a burnout
 * schedule. Undated things (tasks, steps, decisions) are spread a few a day.
 */
export type BounceKind = 'launch' | 'task' | 'step' | 'decision';

export interface BounceItem {
  /** Stable per run: "launch:<id>:<day>", "task:<id>", "step:<id>", "decision:<id>". */
  key: string;
  kind: BounceKind;
  title: string;
  /** The date it slipped from. */
  from: string;
  /** Timed items hold a slot: their time of day ("HH:MM") and length. Undated ones are null. */
  atTime: string | null;
  minutes: number | null;
  /** The task a step sits under (shown with it). */
  parent?: string;
  launch?: Launch;
  task?: Task;
  decision?: Decision;
}

export interface BouncePlaced extends BounceItem {
  day: string;
  /** The new start, for timed items. */
  at: string | null;
}

/** A repeating launch's missed run: it comes round again by itself, so it's only cleared, never moved. */
export interface BounceRepeat {
  key: string;
  launch: Launch;
  day: string;
}

export interface BounceOptions {
  start: 'today' | 'tomorrow';
  /** Most minutes of timed blocks a day (what's already there + what's moved in). */
  capMin: number;
  /** Most undated items (tasks, steps, decisions) moved onto one day. */
  perDay: number;
}

export const DEFAULT_BOUNCE: BounceOptions = { start: 'today', capMin: 6 * 60, perDay: 3 };
/** The button shows from this many. */
export const BOUNCE_MIN = 3;

const DONE_DECISION = new Set(['decided', 'done']);
/** Same rule as the schedule guardrails: check-off launches and hourly ones aren't blocks. */
const isBlock = (x: Launch) => x.active && x.repeat !== 'hourly' && !['h2o', 'food', 'vices'].includes(x.logKind ?? '');
const noon = (iso: string) => new Date(`${iso}T12:00:00`);
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const addDay = (iso: string, n: number) => {
  const d = noon(iso);
  d.setDate(d.getDate() + n);
  return isoDate(d);
};

/** Google's times are kept as en-CA text ("1:00 p.m."); ours as "HH:MM". */
export function clockMinutes(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const m = raw.trim().match(/^(\d{1,2}):(\d{2})\s*([ap])?\.?\s*m?\.?/i);
  if (!m) return null;
  let h = Number(m[1]) % 24;
  const ap = m[3]?.toLowerCase();
  if (ap === 'p' && h < 12) h += 12;
  if (ap === 'a' && h === 12) h = 0;
  return h * 60 + Number(m[2]);
}

/** Everything that slipped, oldest first. */
export function gatherSlipped(x: {
  launches: Launch[];
  log: LaunchLog[];
  tasks: Task[];
  decisions: Decision[];
  now: Date;
  offDays?: string[];
}): { items: BounceItem[]; repeats: BounceRepeat[] } {
  const today = isoDate(x.now);
  const items: BounceItem[] = [];
  const repeats: BounceRepeat[] = [];
  const missed = missedRuns(x.launches, x.log, x.now, 7, new Set(x.offDays ?? []));
  const movingLaunch = new Set<string>();
  for (const { launch: l, day } of missed) {
    if (!l.active) continue;
    if (l.repeat !== 'once') {
      repeats.push({ key: `launch:${l.id}:${day}`, launch: l, day });
      continue;
    }
    movingLaunch.add(l.id);
    items.push({ key: `launch:${l.id}:${day}`, kind: 'launch', title: l.title, from: day, atTime: l.atTime, minutes: Math.max(1, l.minutes), launch: l });
  }
  const live = x.tasks.filter((t) => !t.deletedAt && !t.done && !t.cleared);
  const parents = new Map(x.tasks.map((t) => [t.id, t]));
  for (const t of live) {
    if (isRecurring(t)) continue;
    // A task tied to a missed launch moves with that launch.
    if (t.launchId && movingLaunch.has(t.launchId)) continue;
    if (!t.parentId) {
      if (!t.endDate || t.endDate >= today) continue;
      const timed = !!t.atTime && !t.launchId;
      items.push({ key: `task:${t.id}`, kind: 'task', title: taskName(t), from: t.endDate, atTime: timed ? t.atTime : null, minutes: timed ? 60 : null, task: t });
    } else {
      const parent = parents.get(t.parentId);
      if (!parent || parent.deletedAt || parent.done) continue;
      if (!t.endDate || t.endDate >= today) continue;
      items.push({ key: `step:${t.id}`, kind: 'step', title: taskName(t), parent: taskName(parent), from: t.endDate, atTime: null, minutes: null, task: t });
    }
  }
  // Planner decisions linked to a task follow that task's step, so only the unlinked ones are moved here.
  for (const d of x.decisions) {
    if (d.taskId || DONE_DECISION.has(d.status) || !d.decideBy || d.decideBy >= today) continue;
    items.push({ key: `decision:${d.id}`, kind: 'decision', title: d.title || 'Decision', from: d.decideBy, atTime: null, minutes: null, decision: d });
  }
  items.sort((a, b) => a.from.localeCompare(b.from) || (a.atTime ?? '99').localeCompare(b.atTime ?? '99'));
  return { items, repeats };
}

type Block = { s: number; e: number };

/**
 * Fit the picked items into the days ahead. Timed items: same time of day if it's free, else the next free start
 * that day (or from the start of the day), else the next day under the cap. Undated items: `perDay` a day.
 */
export function planBounce(
  items: BounceItem[],
  ctx: { launches: Launch[]; tasks: Task[]; events: CalEvent[]; now: Date; offDays?: string[] },
  opt: BounceOptions = DEFAULT_BOUNCE,
  horizon = 28
): { placed: BouncePlaced[]; unplaced: BounceItem[] } {
  const off = new Set(ctx.offDays ?? []);
  const today = isoDate(ctx.now);
  const first = opt.start === 'today' ? today : addDay(today, 1);
  // Today: nothing before the next quarter hour from now.
  const nowMin = ctx.now.getHours() * 60 + ctx.now.getMinutes();
  const earliestToday = Math.ceil((nowMin + 5) / 15) * 15;
  const moving = new Set(items.map((i) => i.launch?.id ?? i.task?.id).filter(Boolean) as string[]);

  const blocksCache = new Map<string, Block[]>();
  const loadCache = new Map<string, number>();
  function existing(day: string): Block[] {
    const hit = blocksCache.get(day);
    if (hit) return hit;
    const out: Block[] = [];
    for (const o of ctx.launches) {
      if (moving.has(o.id) || !isBlock(o) || !happensOn(o, noon(day))) continue;
      const s = toMinutes(o.onceTime && o.onceTime.date === day ? o.onceTime.atTime : o.atTime);
      out.push({ s, e: s + Math.max(1, o.minutes) });
    }
    for (const t of ctx.tasks) {
      if (moving.has(t.id) || !t.atTime || t.launchId || t.done || t.deletedAt || isRecurring(t)) continue;
      if ((t.endDate ?? t.startDate) !== day) continue;
      const s = toMinutes(t.atTime);
      out.push({ s, e: s + 60 });
    }
    for (const ev of ctx.events) {
      if (ev.startDate > day || ev.endDate < day) continue;
      const s = clockMinutes(ev.google?.time ?? null);
      if (s === null) continue; // all-day: doesn't hold time
      if (ev.startDate !== day) continue;
      out.push({ s, e: s + 60 });
    }
    blocksCache.set(day, out);
    loadCache.set(day, out.reduce((n, b) => n + (b.e - b.s), 0));
    return out;
  }
  const fits = (blocks: Block[], from: number, len: number): number | null => {
    let t = from;
    for (let moved = true; moved; ) {
      moved = false;
      for (const b of blocks) {
        if (t < b.e && b.s < t + len) {
          t = b.e;
          moved = true;
        }
      }
    }
    return t + len <= 1440 ? t : null;
  };

  const placedBlocks = new Map<string, Block[]>();
  const placedLoad = new Map<string, number>();
  const undatedCount = new Map<string, number>();
  const placed: BouncePlaced[] = [];
  const unplaced: BounceItem[] = [];

  for (const it of items) {
    let done = false;
    for (let i = 0; i < horizon && !done; i++) {
      const day = addDay(first, i);
      if (off.has(day)) continue;
      if (it.minutes === null) {
        const n = undatedCount.get(day) ?? 0;
        if (n >= opt.perDay) continue;
        undatedCount.set(day, n + 1);
        placed.push({ ...it, day, at: null });
        done = true;
        continue;
      }
      const len = it.minutes;
      const blocks = [...existing(day), ...(placedBlocks.get(day) ?? [])];
      const load = (loadCache.get(day) ?? 0) + (placedLoad.get(day) ?? 0);
      // The cap: a day already full takes nothing more (a single long block can still go on an empty day).
      if (load + len > opt.capMin && load > 0) continue;
      const floor = day === today ? earliestToday : 0;
      const want = Math.max(toMinutes(it.atTime ?? '09:00'), floor);
      const at = fits(blocks, want, len) ?? fits(blocks, floor, len);
      if (at === null) continue;
      placedBlocks.set(day, [...(placedBlocks.get(day) ?? []), { s: at, e: at + len }]);
      placedLoad.set(day, (placedLoad.get(day) ?? 0) + len);
      placed.push({ ...it, day, at: hhmm(at) });
      done = true;
    }
    if (!done) unplaced.push(it);
  }
  placed.sort((a, b) => a.day.localeCompare(b.day) || (a.at ?? '99:99').localeCompare(b.at ?? '99:99'));
  return { placed, unplaced };
}

/** The saved versions of what moved. */
export function applyBounce(placed: BouncePlaced[]): { launches: Launch[]; tasks: Task[]; decisions: Decision[] } {
  const launches = new Map<string, Launch>();
  const tasks = new Map<string, Task>();
  const decisions = new Map<string, Decision>();
  for (const p of placed) {
    if (p.kind === 'launch' && p.launch) {
      const l = launches.get(p.launch.id) ?? p.launch;
      const more = l.moreDates ?? [];
      // A one-time launch on several dates: only the missed date moves.
      const next: Launch =
        l.onDate !== p.from && more.includes(p.from)
          ? { ...l, moreDates: more.map((d) => (d === p.from ? p.day : d)), movedTo: null }
          : { ...l, onDate: p.day, atTime: p.at ?? l.atTime, onceTime: null, movedTo: null };
      launches.set(l.id, next);
    } else if ((p.kind === 'task' || p.kind === 'step') && p.task) {
      const t = tasks.get(p.task.id) ?? p.task;
      tasks.set(t.id, {
        ...t,
        endDate: p.day,
        startDate: t.startDate && t.startDate > p.day ? p.day : t.startDate,
        atTime: p.kind === 'task' && p.at ? p.at : t.atTime
      });
    } else if (p.kind === 'decision' && p.decision) {
      decisions.set(p.decision.id, { ...p.decision, decideBy: p.day });
    }
  }
  return { launches: [...launches.values()], tasks: [...tasks.values()], decisions: [...decisions.values()] };
}
