// The calculator's WhatsApp offer text (docs/08 §3); labels come from ar.json `ar.pricing`.
import { counted, type PluralForm } from '@ab/core';
import type { PackageId } from '../catalog';
import type { CurrencyIso } from '../currency';
import { amountWithSign } from '../money-text';
import type { Quote } from '../quote';

export interface OfferLabels {
  waIntro: string;
  packages: Readonly<Record<PackageId, { name: string; sessions: string }>> & {
    custom: { name: string };
  };
  customSessions: Readonly<Record<PluralForm, string>>;
  durations: Readonly<Record<string, string>>;
  /** Carries `{n}`, the minutes of a length without a word of its own. */
  durationOther: string;
  currencies: Readonly<Record<CurrencyIso, string>>;
  perCircle: string;
  studentsLabel: string;
  total: string;
  discountLabel: string;
  afterDiscount: string;
  trialNote: string;
}

/** A package's name and lesson count in words; a custom count follows the plural rules. */
export function packageWords(
  q: Quote,
  t: Pick<OfferLabels, 'packages' | 'customSessions'>,
): { name: string; sessions: string } {
  if (q.package !== 'custom') return t.packages[q.package];
  return { name: t.packages.custom.name, sessions: counted(t.customSessions, q.lessons) };
}

type DurationLabels = Pick<OfferLabels, 'durations' | 'durationOther'>;

/** A lesson duration in words; one without a label is said in minutes. */
export function durationWords(minutes: number, t: DurationLabels): string {
  return t.durations[String(minutes)] ?? t.durationOther.replace('{n}', String(minutes));
}

/** A name like the bulk package's already says its lessons, so they are not said twice. */
export const namesItsSessions = (words: { name: string; sessions: string }): boolean =>
  words.name.includes(words.sessions);

/** The package as the offer and the price list name it: name, lessons, minutes per lesson. */
export function packageLine(
  q: Quote,
  t: Pick<OfferLabels, 'packages' | 'customSessions' | 'perCircle'> & DurationLabels,
): string {
  const words = packageWords(q, t);
  const minutes = `${durationWords(q.duration, t)} ${t.perCircle}`;
  const inside = namesItsSessions(words) ? minutes : `${words.sessions} - ${minutes}`;
  return `${words.name} (${inside})`;
}

/** A custom `total` is the only total said, so the contradicting discount lines are dropped. */
export function offerText(q: Quote, t: OfferLabels, total?: number): string {
  const money = (n: number) => amountWithSign(n, t.currencies[q.currency]);
  const head = [`${t.waIntro} ${packageLine(q, t)}`, `${t.studentsLabel}: ${q.students}`];
  const priced = total === undefined ? pricedLines(q, t, money) : [`${t.total}: ${money(total)}`];
  return [...head, ...priced, t.trialNote].join('\n');
}

/** The calculator's total, then the discount and the price after it when there is one. */
function pricedLines(q: Quote, t: OfferLabels, money: (n: number) => string): string[] {
  const discounted = q.discount > 0;
  const discount = discounted
    ? [`${t.discountLabel}: ${q.discount}%`, `${t.afterDiscount}: ${money(q.afterDiscount)}`]
    : [];
  return [`${t.total}: ${money(q.total)}`, ...discount];
}
