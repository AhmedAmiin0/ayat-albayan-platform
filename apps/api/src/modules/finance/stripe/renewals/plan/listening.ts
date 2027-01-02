import type { RenewalWhy } from '@ab/shared';
import { z } from 'zod';
import type { Answer, Step, StepInput } from '@/modules/finance/stripe/renewals/renewals.types';
import { isDaytime, mayReply, passed } from './renewal-times';
import { closeAndTell, firstOf, tellOnce, WAIT, when } from './steps';
import type { StepRule } from './plan.types';
import { cameBack } from './verdict';

// The link was held back (131049), so the family has no address yet: any word from it brings one.

const QUIET_HOURS = 48;
/** A short stop of sending is nobody's to follow up. */
const STOPPED_HOURS = 1;
const SILENT_HOURS = 14 * 24;

const silentFor = (i: StepInput, hours: number): boolean => passed(i.row.changed_at, hours, i.now);

/** An answer a person must read; a text and a voice note keep the row open. */
const ENDING = z
  .record(
    z.enum(['stop', 'file', 'paid', 'no', 'text', 'voice']),
    z.enum(['opted_out', 'sent_file', 'says_paid', 'said_no']).nullable(),
  )
  .readonly()
  .decode({
    stop: 'opted_out',
    file: 'sent_file',
    paid: 'says_paid',
    no: 'said_no',
    text: null,
    voice: null,
  });

const endingOf = (answer: Answer | null): RenewalWhy | null => answer && ENDING[answer.kind];

const isToldNothing = (i: StepInput): boolean => i.row.told_why === null;

const officeWrote: StepRule = (i) => {
  const told = isToldNothing(i) ? { tell: 'in_talk' as const } : {};
  return i.facts.staffWrote ? { do: 'close', why: 'handled', ...told } : null;
};

const ended: StepRule = (i) => {
  const why = i.facts.optedOut ? 'opted_out' : endingOf(i.answer);
  return why && closeAndTell(why);
};

/** The family wrote and nothing may leave: once it lasts, a person sends the address. */
const unanswered = (i: StepInput, at: string): Step =>
  i.mode !== 'on' && passed(at, STOPPED_HOURS, i.now) ? tellOnce(i.row, 'not_ready') : WAIT;

const wroteText: StepRule = (i) => {
  if (i.answer?.kind !== 'text') return null;
  const may = i.mode === 'on' && mayReply(i.answer.at, i.facts.guardian.tz, i.now);
  return may ? { do: 'send_reply', to: i.answer } : unanswered(i, i.answer.at);
};

const sentVoice: StepRule = (i) =>
  i.answer?.kind === 'voice' ? tellOnce(i.row, 'sent_voice') : null;

const mayFallBack = (i: StepInput): boolean =>
  i.row.state === 'link_sent' && i.mode === 'on' && isDaytime(i.facts.guardian.tz, i.now);

/** The fallback is on its way or there; without it nothing reached the family. */
const isNoticed = ({ sent }: StepInput): boolean =>
  sent.notice === 'arrived' || sent.notice === 'pending';

const fallbackFailed = (i: StepInput): boolean => i.row.state === 'notice_sent' && !isNoticed(i);

/** Whoever heard of this row once looks at the chat already. */
const quiet: StepRule = (i) => {
  const isDue = isToldNothing(i) && (fallbackFailed(i) || silentFor(i, QUIET_HOURS));
  return isDue ? { do: 'tell', why: isNoticed(i) ? 'no_answer' : 'not_delivered' } : null;
};

/** What a row does while it listens, in the order of its table. */
export const listening: StepRule = firstOf([
  when((i) => i.sent.link === 'arrived', { do: 'back_to_link' }),
  when((i) => cameBack(i.facts), closeAndTell('came_back')),
  officeWrote,
  ended,
  wroteText,
  sentVoice,
  when((i) => silentFor(i, SILENT_HOURS), { do: 'close', why: 'silent' }),
  when(mayFallBack, { do: 'send_notice' }),
  quiet,
]);
