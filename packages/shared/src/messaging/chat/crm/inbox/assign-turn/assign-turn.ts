import type { TurnCandidate } from './assign-turn.types';

const turnOf = (c: TurnCandidate): number =>
  c.lastAssignedAt === null ? Number.NEGATIVE_INFINITY : Date.parse(c.lastAssignedAt);

const sameTurn = (a: TurnCandidate, b: TurnCandidate): boolean => turnOf(a) === turnOf(b);

const goesBefore = (a: TurnCandidate, b: TurnCandidate): boolean =>
  turnOf(a) < turnOf(b) || (sameTurn(a, b) && a.id < b.id);

/**
 * The available person whose last assignment is oldest (never first), ties by id: the same input
 * always picks the same person, so a repeated auto-assign run cannot split a turn.
 */
export const pickByTurn = <T extends TurnCandidate>(candidates: readonly T[]): T | null =>
  candidates
    .filter((c) => c.available)
    .reduce<T | null>((best, c) => (best === null || goesBefore(c, best) ? c : best), null);
