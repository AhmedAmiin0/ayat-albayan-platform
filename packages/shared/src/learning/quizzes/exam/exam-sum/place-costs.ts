import { totalOf } from '../../points';
import type { SchemeBody, SchemePart } from '../../schemes';
import type { CountedPlace, PartCosts } from './exam-sum.types';
import { chargedCounts } from './place-counts';

/** The shares add up to the whole exactly: what does not divide goes to the first places. */
const shareOf = (whole: number, count: number, place: number): number =>
  Math.floor(whole / count) + (place < whole % count ? 1 : 0);

const losingPart = ({ kinds, lose_after: lose }: SchemeBody): string | undefined =>
  kinds.find(({ key }) => key === lose?.kind)?.part;

/** What each place costs in one part, before any ceiling. */
function rawCosts(scheme: SchemeBody, part: SchemePart, places: readonly CountedPlace[]): number[] {
  const byKind = scheme.kinds
    .filter((kind) => kind.part === part.key)
    .map((kind) => chargedCounts(kind, places).map((count) => count * kind.cost));
  return places.map((_, i) => totalOf(byKind.map((costs) => costs[i] ?? 0)));
}

/**
 * Where a place can be lost, no place costs more than its share. Without that ceiling one more
 * mistake could raise the sum: 25 alerts would cost 25 and the lost place only 20.
 */
function placeCosts(
  scheme: SchemeBody,
  part: SchemePart,
  places: readonly CountedPlace[],
): number[] {
  const costs = rawCosts(scheme, part, places);
  if (scheme.lose_after === null) return costs;
  const loses = losingPart(scheme) === part.key;
  return costs.map((cost, i) => {
    const share = shareOf(part.out_of, places.length, i);
    return loses && places[i]?.lost === true ? share : Math.min(cost, share);
  });
}

/** The costs of every part the taps take from. */
export const partCosts = (scheme: SchemeBody, places: readonly CountedPlace[]): PartCosts[] =>
  scheme.parts
    .filter(({ by }) => by === 'taps')
    .map((part) => ({ part, costs: placeCosts(scheme, part, places) }));
