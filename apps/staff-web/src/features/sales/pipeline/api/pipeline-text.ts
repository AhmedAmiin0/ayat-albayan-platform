import type { LeadStatus } from '@ab/catalog';
import { formatPhone } from '@ab/core';
import type { DealCard, PipelineCard, PipelineMoveReason } from '@ab/shared';
import { clockOf, weekdayDayMonth } from '@ab/time';
import { t, viewerZone, type Clock } from '@ab/web-kit';

const P = t.crm.pipeline;

export const stageLabel = (stage: LeadStatus): string => t.enums.leadStatus[stage];

/** The card's name: the lead's or the family's, else the number (inbox.read only), else a word. */
export function cardName(card: Pick<PipelineCard, 'name' | 'phone'>): string {
  if (card.name !== null && card.name.trim() !== '') return card.name;
  return card.phone === null ? P.card.noName : formatPhone(card.phone);
}

/** A deal's title, or its word when the title holds a number the viewer may not see. */
export const dealTitle = (card: Pick<DealCard, 'title'>): string =>
  card.title ?? P.deals.hiddenTitle;

/** A name for a sentence: a number is isolated left to right inside the Arabic words. */
export const spokenName = (card: Pick<PipelineCard, 'name' | 'phone'>): string =>
  card.name !== null && card.name.trim() !== '' ? card.name : `\u2066${cardName(card)}\u2069`;

/** {day} and {time} of an instant in the viewer's zone. */
export function dayAndTime(iso: string, clock: Clock): { day: string; time: string } {
  const at = new Date(iso);
  const tz = viewerZone();
  return {
    day: weekdayDayMonth(at, { tz, locale: clock.locale }),
    time: clockOf(at, { ...clock, tz }),
  };
}

export const fill = (text: string, values: Record<string, string>): string =>
  Object.entries(values).reduce((out, [key, value]) => out.split(`{${key}}`).join(value), text);

interface ReasonAsk {
  reason: PipelineMoveReason;
  at: string | null;
  clock: Clock;
  now: Date;
}

/** The words of a reason; a time it names is filled in, within minutes once it has passed. */
export function reasonText({ reason, at, clock, now }: ReasonAsk): string {
  if (at === null) return fill(P.reasons[reason], { when: P.move.soon });
  const { day, time } = dayAndTime(at, clock);
  const when = Date.parse(at) <= now.getTime() ? P.move.soon : `${day} ${time}`;
  return fill(P.reasons[reason], { day, time, when });
}

/** A name, title or stage inside a sentence: isolated (U+2068 … U+2069) in either direction. */
export const isolated = (text: string): string => `\u2068${text}\u2069`;
