import { broadcastStateSchema, type StopReason } from '@ab/shared';
import { restEndsAt } from '@ab/time';
import { z } from 'zod';
import type { BeforeSendVerdict } from '@/modules/messaging/whatsapp';
import type { SendCheck } from './send-check.schemas';

/** A row of a campaign that cannot go now is asked again this much later. */
const HOLD_MS = 10 * 60_000;

const stepSchema = z.enum(['go', 'wait', 'drop']);
type Step = z.infer<typeof stepSchema>;

/** What each campaign state means for a row already queued (rules 10, 11). */
const BY_STATE = z.record(broadcastStateSchema, stepSchema).readonly().decode({
  running: 'go',
  paused: 'wait',
  held: 'wait',
  draft: 'wait',
  scheduled: 'wait',
  done: 'drop',
  cancelled: 'drop',
});

interface VerdictInput {
  check: SendCheck;
  /** crm_broadcasts_enabled, read uncached. */
  sectionOn: boolean;
  /** MarketingAllowed over the person's addresses. */
  allowed: boolean;
  now: Date;
}

const later = (now: Date): BeforeSendVerdict => ({
  kind: 'wait',
  until: new Date(now.getTime() + HOLD_MS),
});
const drop = (reason: StopReason): BeforeSendVerdict => ({ kind: 'drop', reason });

/** The first reason a person of a running campaign must not get the row, or null. */
function personStop({ check, allowed }: VerdictInput): StopReason | null {
  const stops: readonly [boolean, StopReason][] = [
    [check.person_state === null, 'left_audience'],
    [check.person_state === 'stopped', check.person_reason ?? 'stopped'],
    [!check.live, 'contact_gone'],
    [check.family_without_tick, 'became_family'],
    [check.wrote_after_start, 'wrote_after_start'],
    [!allowed, 'stopped'],
  ];
  return stops.find(([stop]) => stop)?.[1] ?? null;
}

/** Rest hours (23:00-08:00 in the person's zone): wait until 08:00; else send. */
function inTheDay({ check, now }: VerdictInput): BeforeSendVerdict {
  const until = restEndsAt(now, check.zone);
  return until === null ? { kind: 'send' } : { kind: 'wait', until };
}

/**
 * The campaign owner right before a row is claimed (docs/77-crm-campaigns-plan rules 8, 10, 11,
 * 16). It only reads. The switch and a paused or held campaign make the row wait; a cancelled
 * campaign or a person who stopped, left or wrote since the start drops it; a test copy is
 * asked only about the hour.
 */
export function broadcastVerdict(input: VerdictInput): BeforeSendVerdict {
  const step: Step = input.sectionOn ? stepOf(input.check) : 'wait';
  return STEPS[step](input);
}

/** A test copy is sent from the review step, so the campaign is still a draft (rule 14). */
const isTestCopy = (check: SendCheck): boolean => check.found && check.test;

const stepOf = (check: SendCheck): Step => {
  if (isTestCopy(check)) return 'go';
  return check.found ? BY_STATE[check.state] : 'drop';
};

/** A running campaign asks about the person (a test copy only about the hour). */
function personVerdict(input: VerdictInput): BeforeSendVerdict {
  const stop = input.check.test ? null : personStop(input);
  return stop === null ? inTheDay(input) : drop(stop);
}

const STEPS: Readonly<Record<Step, (input: VerdictInput) => BeforeSendVerdict>> = {
  go: personVerdict,
  wait: (input) => later(input.now),
  drop: () => drop('cancelled'),
};
