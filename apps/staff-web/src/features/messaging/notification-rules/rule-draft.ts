import {
  isTimedKey,
  NOTIFICATION_CHANNELS,
  type NotificationChannel,
  type NotificationRuleView,
  type RulePatchInput,
} from '@ab/shared';
import type { Clock } from '@ab/web-kit';
import { t } from '@ab/web-kit';
import { channelWords, fillText, timingText } from './rule-text';
import { parseTiming, sameTiming, timingDraft, type TimingDraft } from './rule-timing';

// One row's unsaved choices (everything but the switch, which saves on its own) and the PATCH body
// that carries only what changed (docs/23b §4).

export interface RuleDraft {
  channels: NotificationChannel[];
  timing: TimingDraft | null;
  number_id: string | null;
}

export type DraftResult =
  | { ok: true; patch: Omit<RulePatchInput, 'enabled' | 'confirmText'>; changes: string[] }
  | { ok: false; error: string };

/** The draft that matches the stored row. */
export function draftOf(rule: NotificationRuleView): RuleDraft {
  return {
    channels: [...rule.channels],
    timing: isTimedKey(rule.key) ? timingDraft(rule.key, rule.timing) : null,
    number_id: rule.number_id,
  };
}

const ordered = (xs: readonly NotificationChannel[]): NotificationChannel[] =>
  NOTIFICATION_CHANNELS.filter((ch) => xs.includes(ch));
const sameChannels = (
  a: readonly NotificationChannel[],
  b: readonly NotificationChannel[],
): boolean => ordered(a).join() === ordered(b).join();

export interface DraftInput {
  rule: NotificationRuleView;
  draft: RuleDraft;
  /** Null means the template's number. */
  numberName: (id: string | null) => string;
  /** The cycle the row renders with (useClock), for the timing words. */
  clock: Clock;
}

const instead = (now: string, was: string) =>
  fillText(t.notificationRules.insteadOf, { new: now, old: was });
const UNCHANGED: DraftResult = { ok: true, patch: {}, changes: [] };

function timingResult({ rule, draft, clock }: DraftInput): DraftResult {
  if (!draft.timing) return UNCHANGED;
  const parsed = parseTiming(draft.timing);
  if (!parsed.ok) return parsed;
  if (sameTiming(parsed.value, rule.timing)) return UNCHANGED;
  const was = timingText(rule.key, rule.timing, clock) ?? t.notificationRules.timing.sameAsFamily;
  const now = timingText(rule.key, parsed.value, clock) ?? '';
  return { ok: true, patch: { timing: parsed.value }, changes: [instead(now, was)] };
}

export function draftResult(input: DraftInput): DraftResult {
  const { rule, draft, numberName } = input;
  const timing = timingResult(input);
  if (!timing.ok) return timing;
  const patch = { ...timing.patch };
  const changes = [...timing.changes];
  if (!sameChannels(draft.channels, rule.channels)) {
    patch.channels = ordered(draft.channels);
    changes.push(instead(channelWords(draft.channels), channelWords(rule.channels)));
  }
  if (draft.number_id !== rule.number_id) {
    patch.number_id = draft.number_id;
    changes.push(instead(numberName(draft.number_id), numberName(rule.number_id)));
  }
  return { ok: true, patch, changes };
}

/** Is anything left to save (a change, or an edit that does not parse yet)? */
export const isDirty = (result: DraftResult): boolean => !result.ok || result.changes.length > 0;
