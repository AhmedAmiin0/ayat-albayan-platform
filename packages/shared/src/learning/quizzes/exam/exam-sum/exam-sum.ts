import type { SchemeBody, SchemePart } from '../../schemes';
import type { ExamPartSum, ExamPlaceSum, ExamSum, FinishRefusal } from './exam-sum.schemas';
import type { ExamSession } from './exam-sum.types';
import { chargedCounts, heardPlaces } from './place-counts';

const total = (points: readonly number[]): number => points.reduce((sum, one) => sum + one, 0);

/** The shares add up to the whole exactly: what does not divide goes to the first places. */
const shareOf = (whole: number, count: number, place: number): number =>
  Math.floor(whole / count) + (place < whole % count ? 1 : 0);

const losingPart = ({ kinds, lose_after: lose }: SchemeBody): string | undefined =>
  kinds.find(({ key }) => key === lose?.kind)?.part;

/** What each place costs in one part, before any ceiling. */
function rawCosts(scheme: SchemeBody, part: SchemePart, places: readonly ExamPlaceSum[]): number[] {
  const byKind = scheme.kinds
    .filter((kind) => kind.part === part.key)
    .map((kind) => chargedCounts(kind, places).map((count) => count * kind.cost));
  return places.map((_, i) => total(byKind.map((costs) => costs[i] ?? 0)));
}

/**
 * Where a place can be lost, no place costs more than its share. Without that ceiling one more
 * mistake could raise the sum: 25 alerts would cost 25 and the lost place only 20.
 */
function placeCosts(
  scheme: SchemeBody,
  part: SchemePart,
  places: readonly ExamPlaceSum[],
): number[] {
  const costs = rawCosts(scheme, part, places);
  if (scheme.lose_after === null) return costs;
  const loses = losingPart(scheme) === part.key;
  return costs.map((cost, i) => {
    const share = shareOf(part.out_of, places.length, i);
    return loses && places[i]?.lost === true ? share : Math.min(cost, share);
  });
}

const tapsPoints = (
  scheme: SchemeBody,
  part: SchemePart,
  places: readonly ExamPlaceSum[],
): number =>
  places.length === 0 ? 0 : Math.max(0, part.out_of - total(placeCosts(scheme, part, places)));

const givenPoints = (part: SchemePart, given: ExamSession['given']): number | null => {
  const points = given[part.key];
  return points === undefined ? null : Math.min(points, part.out_of);
};

/** The sum of an oral exam, the same on the phone without a line and on the server. */
export function examSumOf(session: ExamSession): ExamSum {
  const { scheme, given } = session;
  const places = heardPlaces(session);
  const parts: ExamPartSum[] = scheme.parts.map((part) => ({
    key: part.key,
    points: part.by === 'taps' ? tapsPoints(scheme, part, places) : givenPoints(part, given),
    out_of: part.out_of,
  }));
  return {
    points: total(parts.map(({ points }) => points ?? 0)),
    out_of: total(parts.map(({ out_of: outOf }) => outOf)),
    parts,
    places,
  };
}

const REFUSALS: readonly { code: FinishRefusal; when: (sum: ExamSum) => boolean }[] = [
  { code: 'no_place_heard', when: ({ places }) => places.length === 0 },
  { code: 'part_missing', when: ({ parts }) => parts.some(({ points }) => points === null) },
];

/** Why an exam cannot be finished yet; null = it can. */
export const finishRefusal = (sum: ExamSum): FinishRefusal | null =>
  REFUSALS.find(({ when }) => when(sum))?.code ?? null;
