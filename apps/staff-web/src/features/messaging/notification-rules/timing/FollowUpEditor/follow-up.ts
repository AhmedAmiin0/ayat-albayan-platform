import { MAX_FOLLOW_UPS } from '@/features/messaging/notification-rules/rule-timing';
import type { FollowUp } from './FollowUpEditor.types';

const MAX_HOURS = 720;
const STEP_HOURS = 24;

export const withHour = (draft: FollowUp, i: number, value: string): FollowUp => ({
  ...draft,
  hours: draft.hours.map((h, j) => (j === i ? value : h)),
});

export const withoutHour = (draft: FollowUp, i: number): FollowUp => ({
  ...draft,
  hours: draft.hours.filter((_, j) => j !== i),
});

/** A new follow-up comes a day after the last one, capped at the editor's maximum. */
export function withNextHour(draft: FollowUp): FollowUp {
  const last = Number(draft.hours.at(-1) ?? 0);
  const base = Number.isFinite(last) ? last : 0;
  return { ...draft, hours: [...draft.hours, String(Math.min(MAX_HOURS, base + STEP_HOURS))] };
}

/** Only the last of two or more follow-ups can be removed, so the list shrinks at its end. */
export const removable = (hours: readonly string[], i: number): boolean =>
  hours.length > 1 && i === hours.length - 1;

export const canAdd = (hours: readonly string[]): boolean => hours.length < MAX_FOLLOW_UPS;
