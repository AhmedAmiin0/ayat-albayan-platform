import type { PipelineCard, PipelineTrial, PipelineTrialState } from '@ab/shared';
import {
  cardChat,
  cardName,
  dayAndTime,
  fill,
  type PipelineBase,
} from '@/features/sales/pipeline/api';
import { formatAge } from '@/features/sales/leads';
import { t, type Clock } from '@ab/web-kit';
import type { LeadCardView } from './LeadCard.types';

const P = t.crm.pipeline;

const fullTimeOf = (iso: string, clock: Clock): string => {
  const { day, time } = dayAndTime(iso, clock);
  return `${day} ${time}`;
};

/** A trial still to come or under way: its time until it ends, then the question whether held. */
function openTrial(trial: PipelineTrial, now: Date, clock: Clock): string {
  const ended = trial.ends_at !== null && Date.parse(trial.ends_at) <= now.getTime();
  return ended || trial.starts_at === null
    ? P.card.trialEnded
    : fill(P.card.trialAt, dayAndTime(trial.starts_at, clock));
}

const TRIAL_LINES: Readonly<
  Record<PipelineTrialState, (trial: PipelineTrial, now: Date, clock: Clock) => string>
> = {
  ahead: openTrial,
  awaiting: openTrial,
  attended: () => P.card.trialAttended,
  missed: () => P.card.trialMissed,
  none: () => P.card.trialNone,
};

/** In trial booked: the trial's time, the question after it, its outcome or none. */
const trialLine = (card: PipelineCard, now: Date, clock: Clock): string =>
  card.trial === null ? P.card.trialNone : TRIAL_LINES[card.trial.state](card.trial, now, clock);

function followUpLine(card: PipelineCard, clock: Clock): string | null {
  if (card.follow_up === null) return null;
  if (card.follow_up.paused) return t.followUps.paused;
  const at = card.follow_up.at;
  return at === null ? null : fill(t.followUps.next, { time: fullTimeOf(at, clock) });
}

interface LastAsk {
  card: PipelineCard;
  now: Date;
  clock: Clock;
  ownersShown: boolean;
}

/** The card's last line, the first that applies; no owner only while owners are shown. */
function lastLine({ card, now, clock, ownersShown }: LastAsk): string | null {
  if (card.stage === 'trial_booked') return trialLine(card, now, clock);
  const followUp = followUpLine(card, clock);
  if (followUp !== null) return followUp;
  return ownersShown && card.owner === null ? P.owner.none : null;
}

interface ViewAsk extends LastAsk {
  base: PipelineBase;
}

/** The card worded for the viewer: name, age from server_now, second and last line, links. */
export function leadCardView(ask: ViewAsk): LeadCardView {
  const { card, now, base, ownersShown } = ask;
  const name = cardName(card);
  const owner = ownersShown && card.owner !== null ? card.owner : null;
  return {
    id: card.lead_id,
    name,
    age: formatAge(card.last_at, now),
    channel: t.crm.inbox.channel[card.channel],
    second: card.goal ?? card.last_preview,
    last: lastLine(ask),
    owner: owner === null ? null : { ...owner, label: fill(P.owner.spoken, { name: owner.name }) },
    ownerLabel: P.owner.none,
    otherNumber: card.other_number,
    moveLabel: fill(P.card.moveSpoken, { name }),
    chat: card.phone === null ? null : cardChat(base, card.phone),
  };
}
