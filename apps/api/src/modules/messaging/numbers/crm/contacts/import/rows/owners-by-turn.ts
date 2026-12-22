import { pickByTurn, type CrmImportOwner, type TurnCandidate } from '@ab/shared';

interface OwnersInput {
  rows: readonly number[];
  owner: CrmImportOwner;
  people: readonly TurnCandidate[];
  serverNow: Date;
}

/**
 * Each row's owner: nobody, the one person chosen, or the available salespeople by turn with
 * the inbox's own picker (pickByTurn), the one just picked moving to the back so a file spreads
 * evenly, as the inbox's auto-assign does. With nobody available, rows get no owner.
 */
export function ownersByTurn(input: OwnersInput): Map<number, string | null> {
  const owner = input.owner;
  if (owner.kind !== 'auto') {
    const one = owner.kind === 'profile' ? owner.profile_id : null;
    return new Map(input.rows.map((row) => [row, one]));
  }
  const turns = new Map(input.people.map((p) => [p.id, { ...p }]));
  return new Map(
    input.rows.map((row, i) => {
      const pick = pickByTurn([...turns.values()]);
      if (pick === null) return [row, null];
      pick.lastAssignedAt = new Date(input.serverNow.getTime() + i + 1).toISOString();
      return [row, pick.id];
    }),
  );
}
