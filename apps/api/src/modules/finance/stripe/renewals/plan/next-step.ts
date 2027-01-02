import type { RenewalVerdict } from '@ab/shared';
import { paymentState } from '@ab/money';
import type { Step, StepInput } from '@/modules/finance/stripe/renewals/renewals.types';
import { listening } from './listening';
import { isDaytime, passed, waited } from './renewal-times';
import { close, closeAndTell, firstOf, tellOnce, WAIT, when } from './steps';
import type { StepRule } from './plan.types';
import { hasLeft } from './verdict';

/** Nobody waits longer for a first message, or for word of its delivery. */
const GIVE_UP_HOURS = 48;
/** A payment begun in the last minute of a link still ends in time. */
const LINK_GRACE_HOURS = 1;

/** What ends a waiting row at once; every other verdict waits for its time. */
const AT_ONCE: ReadonlyMap<RenewalVerdict, Step> = new Map<RenewalVerdict, Step>([
  ['came_back', { do: 'forget' }],
  ['renewed', close('renewed')],
  ['left', close('left')],
  ['already_written', close('already_written')],
  ['paused', closeAndTell('paused')],
  ['maybe_written', closeAndTell('maybe_written')],
  ['unpaid_package', closeAndTell('unpaid_package')],
  ['owes', closeAndTell('owes')],
  ['sent_file', closeAndTell('sent_file')],
  ['opted_out', closeAndTell('opted_out')],
  ['says_paid', closeAndTell('says_paid')],
  ['said_no', closeAndTell('said_no')],
  ['price', closeAndTell('price')],
]);

const givenUp: StepRule = (i) =>
  passed(i.row.found_at, GIVE_UP_HOURS, i.now)
    ? closeAndTell(i.facts.lessonOpen ? 'lesson_open' : 'not_ready')
    : null;

const isReady = (i: StepInput): boolean =>
  i.verdict === 'send' &&
  i.mode === 'on' &&
  waited(i.row.found_at, i.now) &&
  isDaytime(i.facts.guardian.tz, i.now);

const waiting = firstOf([
  when((i) => i.mode === 'off', close('off')),
  (i) => AT_ONCE.get(i.verdict) ?? null,
  givenUp,
  when(isReady, { do: 'send_link' }),
]);

const ownIs = (state: 'full' | 'partial') => (i: StepInput) =>
  i.facts.own !== null && paymentState(i.facts.own) === state;

const isPaid = (i: StepInput): boolean => i.link?.status === 'paid' || ownIs('full')(i);

/** Another later package holds money too: one of the payments may have to go back. */
const isPaidTwice = (i: StepInput): boolean => isPaid(i) && i.facts.after.some((p) => p.paid > 0);

/** What ends a row with a link, in every state. The verdict is not asked: it reads our messages. */
const linked = firstOf([
  when(isPaidTwice, { do: 'close', why: 'paid', tell: 'paid_twice' }),
  when(isPaid, close('paid')),
  when((i) => i.link?.processing === true, WAIT),
  when(ownIs('partial'), closeAndTell('part_paid')),
  // A page that is open at Stripe would still take money for it.
  when((i) => i.facts.own?.status === 'cancelled', close('link_cancelled')),
  when((i) => i.link?.status !== 'open', close('link_cancelled')),
  when((i) => i.facts.after.length > 0, close('renewed')),
  when((i) => i.facts.paused, closeAndTell('paused')),
  when((i) => hasLeft(i.facts), close('left')),
]);

const isOver = ({ link, now }: StepInput): boolean =>
  link !== null && passed(link.expires_at, LINK_GRACE_HOURS, now);

/** The address went out in this message: nothing is left but the payment. */
const sentBy = (message: 'link' | 'reply') =>
  firstOf([
    when(isOver, closeAndTell('unpaid')),
    (i) => {
      const arrival = i.sent[message];
      const isLate = passed(i.row.changed_at, GIVE_UP_HOURS, i.now);
      const isOpen = arrival === 'arrived' || (arrival === 'pending' && !isLate);
      return isOpen ? WAIT : tellOnce(i.row, 'not_delivered');
    },
  ]);

/** While it has not left, what would have kept it back calls it back. */
const calledBack: StepRule = (i) => {
  if (!i.isLinkQueued) return null;
  return i.verdict === 'came_back' ? closeAndTell('came_back') : (AT_ONCE.get(i.verdict) ?? null);
};

const linkSent = firstOf([
  calledBack,
  (i) => (i.sent.link === 'held_back' ? listening(i) : sentBy('link')(i)),
]);

const BY_STATE: ReadonlyMap<string, StepRule> = new Map<string, StepRule>([
  ['waiting', waiting],
  ['link_sent', firstOf([linked, linkSent])],
  ['notice_sent', firstOf([linked, listening])],
  ['reply_sent', firstOf([linked, sentBy('reply')])],
]);

/** The one thing to do now with a finished package (docs/30 §6); it changes nothing itself. */
export const nextStep = (i: StepInput): Step => BY_STATE.get(i.row.state)?.(i) ?? WAIT;
