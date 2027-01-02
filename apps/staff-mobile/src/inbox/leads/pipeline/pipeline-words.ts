import { formatPhone } from '@ab/core';
import type { LeadStatus } from '@ab/catalog';
import {
  PIPELINE_OWNER_WORDS,
  type PipelineCard,
  type PipelineMove,
  type PipelineOwner,
  type PipelinePerson,
  type PipelineTrialState,
} from '@ab/shared';
import { weekdayDayMonth } from '@ab/time';
import { locale, ltr, t } from '@ab/mobile-kit';
import { z } from 'zod';
import { clockIn } from '@/core/lib/clock';
import type { PipelineClock } from './pipeline.types';

const P = t.crm.pipeline;

const fill = (text: string, values: Record<string, string>): string =>
  Object.entries(values).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);

const dayAndTime = (iso: string, c: PipelineClock) => ({
  day: weekdayDayMonth(new Date(iso), { tz: c.tz, locale }),
  time: clockIn(new Date(iso), c.tz, c.cycle),
});

/** within minutes once the follow-up's time has passed, else its day and time. */
const whenText = (iso: string, c: PipelineClock): string => {
  if (Date.parse(iso) <= c.now.getTime()) return P.move.soon;
  const { day, time } = dayAndTime(iso, c);
  return `${day} ${time}`;
};

/** The lead's or family's name; else the number, isolated left to right; else a plain word. */
export const cardName = (card: Pick<PipelineCard, 'name' | 'phone'>): string =>
  card.name ?? (card.phone === null ? P.card.noName : ltr(formatPhone(card.phone)));

export const stageName = (stage: LeadStatus): string => t.enums.leadStatus[stage];

/** The words of one stage's answer: its reason with the trial or follow-up time it names. */
export function reasonText(move: PipelineMove, c: PipelineClock): string {
  if (move.reason === null) return '';
  const text = P.reasons[move.reason];
  const at = move.at;
  if (at === null) return text;
  return fill(text, { ...dayAndTime(at, c), when: whenText(at, c) });
}

type Trial = NonNullable<PipelineCard['trial']>;

const atText = (iso: string | null, c: PipelineClock): string =>
  iso === null ? P.card.trialNone : fill(P.card.trialAt, dayAndTime(iso, c));
const ended = (trial: Trial, c: PipelineClock): boolean =>
  trial.ends_at !== null && Date.parse(trial.ends_at) <= c.now.getTime();

/** The trial stage's last line: its time until it ends, then asks if they came, or how it went. */
const TRIAL_LINE: Readonly<Record<PipelineTrialState, (tr: Trial, c: PipelineClock) => string>> = {
  ahead: (tr, c) => atText(tr.starts_at, c),
  awaiting: (tr, c) => (ended(tr, c) ? P.card.trialEnded : atText(tr.starts_at, c)),
  attended: () => P.card.trialAttended,
  missed: () => P.card.trialMissed,
  none: () => P.card.trialNone,
};

const trialLine = (card: PipelineCard, c: PipelineClock): string =>
  card.trial === null ? P.card.trialNone : TRIAL_LINE[card.trial.state](card.trial, c);

/** The card's last line, the first that applies (docs/77 «The card»); null for none. */
export function lastLine(card: PipelineCard, c: PipelineClock, owners: boolean): string | null {
  if (card.stage === 'trial_booked') return trialLine(card, c);
  return followUpLine(card.follow_up, c) ?? (owners && card.owner === null ? P.owner.none : null);
}

/** The follow-up stages: the next follow-up's time, or that it is paused; null for none. */
function followUpLine(f: PipelineCard['follow_up'], c: PipelineClock): string | null {
  if (f?.paused) return t.followUps.paused;
  return f?.at ? t.followUps.next.replace('{time}', whenText(f.at, c)) : null;
}

const ownerWordSchema = z.enum(PIPELINE_OWNER_WORDS);
const OWNER_WORDS = z
  .record(ownerWordSchema, z.string())
  .readonly()
  .decode({ all: P.owner.all, mine: P.owner.mine, none: P.owner.none });

/** The owner button's value: all, my leads, no owner or the person's name. */
export function ownerValue(owner: PipelineOwner, people: readonly PipelinePerson[]): string {
  const word = ownerWordSchema.safeParse(owner);
  if (word.success) return OWNER_WORDS[word.data];
  return people.find((p) => p.id === owner)?.name ?? P.owner.all;
}

/** the moved message, the name isolated so a number stays left to right. */
export const movedText = (card: PipelineCard, stage: LeadStatus): string =>
  fill(P.move.moved, { name: `\u2066${cardName(card)}\u2069`, stage: stageName(stage) });
