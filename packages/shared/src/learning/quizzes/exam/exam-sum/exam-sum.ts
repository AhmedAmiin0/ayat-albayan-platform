import { totalOf } from '../../points';
import type { SchemePart } from '../../schemes';
import type { ExamPartSum, ExamPlaceSum, ExamSum, FinishRefusal } from './exam-sum.schemas';
import type { CountedPlace, ExamSession, PartCosts } from './exam-sum.types';
import { partCosts } from './place-costs';
import { countedPlaces } from './place-counts';

const tapsPoints = ({ part, costs }: PartCosts): number =>
  costs.length === 0 ? 0 : Math.max(0, part.out_of - totalOf(costs));

const givenPoints = (part: SchemePart, given: ExamSession['given']): number | null =>
  Object.hasOwn(given, part.key) ? Math.min(given[part.key] ?? 0, part.out_of) : null;

const withCosts = (place: CountedPlace, i: number, parts: readonly PartCosts[]): ExamPlaceSum => ({
  ...place,
  costs: Object.fromEntries(parts.map(({ part, costs }) => [part.key, costs[i] ?? 0])),
});

/** The sum of an oral exam, the same on the phone without a line and on the server. */
export function examSumOf(session: ExamSession): ExamSum {
  const { scheme, given } = session;
  const places = countedPlaces(session);
  const byTaps = partCosts(scheme, places);
  const parts = scheme.parts.map((part): ExamPartSum => {
    const tapped = byTaps.find((one) => one.part === part);
    const points = tapped === undefined ? givenPoints(part, given) : tapsPoints(tapped);
    return { key: part.key, points, out_of: part.out_of };
  });
  return {
    points: totalOf(parts.map(({ points }) => points ?? 0)),
    out_of: totalOf(parts.map(({ out_of: outOf }) => outOf)),
    parts,
    places: places.map((place, i) => withCosts(place, i, byTaps)),
  };
}

const REFUSALS: readonly { code: FinishRefusal; when: (sum: ExamSum) => boolean }[] = [
  { code: 'no_place_heard', when: ({ places }) => places.length === 0 },
  { code: 'places_left', when: ({ places }) => places.some(({ heard }) => !heard) },
  { code: 'part_missing', when: ({ parts }) => parts.some(({ points }) => points === null) },
];

/** Why an exam cannot be finished yet; null = it can. */
export const finishRefusal = (sum: ExamSum): FinishRefusal | null =>
  REFUSALS.find(({ when }) => when(sum))?.code ?? null;
