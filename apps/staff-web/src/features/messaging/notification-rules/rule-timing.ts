import { DAY_BEFORE_HOURS, type AnyRuleTiming, type TimedNotificationKey } from '@ab/shared';
import { westernDigits } from '@ab/money';
import { t } from '@ab/web-kit';
import { z } from 'zod';

// A row's timing as the editor holds it (strings, so a half-typed number stays on screen), and the
// way back to the contract's timing (RULE_TIMING_SCHEMAS bounds, checked here with words in MSA).

export type TimingDraft =
  | { kind: 'lesson_reminder'; minutes: string }
  | { kind: 'lesson_reminder_24h'; at: string }
  | { kind: 'teacher_lesson_reminder'; minutes: string; same: boolean }
  | { kind: 'follow_up_slots'; hours: string[]; from: string; to: string };

export type TimingResult = { ok: true; value: AnyRuleTiming } | { ok: false; error: string };

/** The hour list a follow-up row may hold (docs/26b §6a 1.15: ascending, ≤ 5). */
export const MAX_FOLLOW_UPS = 5;

const storedTiming = z
  .object({
    minutes_before: z.number().optional().catch(undefined),
    send_at_local: z.string().optional().catch(undefined),
    hours: z.array(z.number()).optional().catch(undefined),
    slots_from_hours: z.number().optional().catch(undefined),
    slots_to_days: z.number().optional().catch(undefined),
  })
  .catch({});

type StoredTiming = z.infer<typeof storedTiming>;
type DraftOf = { [D in TimingDraft as D['kind']]: D };

const num = (v: number | undefined, fallback: number): string => String(v ?? fallback);

const DRAFTS: { [K in TimedNotificationKey]: (s: StoredTiming) => DraftOf[K] } = {
  lesson_reminder: (s) => ({ kind: 'lesson_reminder', minutes: num(s.minutes_before, 60) }),
  lesson_reminder_24h: (s) => ({ kind: 'lesson_reminder_24h', at: s.send_at_local ?? '' }),
  teacher_lesson_reminder: (s) => ({
    kind: 'teacher_lesson_reminder',
    minutes: num(s.minutes_before, 60),
    same: s.minutes_before === undefined,
  }),
  follow_up_slots: (s) => ({
    kind: 'follow_up_slots',
    hours: s.hours?.map((h) => String(h)) ?? ['24', '72'],
    from: num(s.slots_from_hours, 12),
    to: num(s.slots_to_days, 7),
  }),
};

/** The editor's copy of a stored timing (null timing = the contract's defaults). */
export function timingDraft(key: TimedNotificationKey, timing: AnyRuleTiming | null): TimingDraft {
  return DRAFTS[key](storedTiming.parse(timing));
}

/** Accepts Arabic-Indic digits from any keypad; null when out of range. */
export function boundedInt(text: string, bounds: { min: number; max: number }): number | null {
  const s = westernDigits(text.trim());
  if (!/^\d+$/.test(s)) return null;
  const n = Number(s);
  return n >= bounds.min && n <= bounds.max ? n : null;
}

const e = () => t.notificationRules.errors;
const MINUTES = { min: 5, max: 720 };
const fail = (error: string): TimingResult => ({ ok: false, error });

const badHours = (hours: (number | null)[]): boolean =>
  hours.length === 0 || hours.length > MAX_FOLLOW_UPS || hours.some((h) => h === null);
const notAscending = (list: number[]): boolean =>
  list.some((h, i) => i > 0 && h <= (list[i - 1] ?? 0));

function followUpWindow(d: DraftOf['follow_up_slots'], list: number[]): TimingResult {
  const from = boundedInt(d.from, { min: 1, max: 168 });
  if (from === null) return fail(e().slotsFrom);
  const to = boundedInt(d.to, { min: 1, max: 30 });
  if (to === null) return fail(e().slotsTo);
  return { ok: true, value: { hours: list, slots_from_hours: from, slots_to_days: to } };
}

function followUp(d: DraftOf['follow_up_slots']): TimingResult {
  const hours = d.hours.map((h) => boundedInt(h, { min: 1, max: 720 }));
  if (badHours(hours)) return fail(e().hours);
  const list = hours.filter((h): h is number => h !== null);
  return notAscending(list) ? fail(e().ascending) : followUpWindow(d, list);
}

function leadTime(text: string): TimingResult {
  const minutes = boundedInt(text, MINUTES);
  return minutes === null ? fail(e().minutes) : { ok: true, value: { minutes_before: minutes } };
}

const PARSERS: { [K in keyof DraftOf]: (d: DraftOf[K]) => TimingResult } = {
  lesson_reminder: (d) => leadTime(d.minutes),
  lesson_reminder_24h: (d) => ({
    ok: true,
    value: { send_at_local: DAY_BEFORE_HOURS.find((h) => h === d.at) ?? null },
  }),
  teacher_lesson_reminder: (d) =>
    d.same ? { ok: true, value: { minutes_before: null } } : leadTime(d.minutes),
  follow_up_slots: followUp,
};

function parseKind<K extends keyof DraftOf>(kind: K, d: DraftOf[K]): TimingResult {
  return PARSERS[kind](d);
}

/** The draft as the contract's timing, or the first problem in words. */
export function parseTiming(d: TimingDraft): TimingResult {
  return parseKind(d.kind, d);
}

const plainObject = z.record(z.string(), z.unknown());

/** Key-order independent equality of two timings (the server may send the keys in any order). */
export function sameTiming(a: unknown, b: unknown): boolean {
  const canon = (v: unknown): string => {
    const obj = plainObject.safeParse(v);
    if (!obj.success) return JSON.stringify(v ?? null);
    const keys = Object.keys(obj.data).sort();
    return `{${keys.map((k) => `${k}:${canon(obj.data[k])}`).join(',')}}`;
  };
  return canon(a) === canon(b);
}
