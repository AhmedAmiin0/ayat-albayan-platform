import type { NumberUpdate } from '@ab/shared';
import { BadRequestException } from '@nestjs/common';
import type { NumberRow } from './numbers.repo';

/** A plain PATCH of wa_numbers (is_default true goes through wa_number_make_default instead). */
export type NumberPatch = Omit<NumberUpdate, 'is_default'> & { is_default?: false } & Partial<
  Pick<NumberRow, 'display_phone_e164' | 'health' | 'checked_at' | 'evolution_sync'>
>;
type Body = Omit<NumberUpdate, 'is_default'>;

/**
 * The engine follows the provider (migration 20261106000700): leaving Evolution clears it;
 * moving to Evolution without one is refused (400 evolution_mode_needed).
 */
function evolutionFields(before: NumberRow, body: Body): Partial<NumberPatch> {
  const provider = body.provider ?? before.provider;
  const mode = body.evolution_mode === undefined ? before.evolution_mode : body.evolution_mode;
  if (provider !== 'evolution') return mode === null ? {} : { evolution_mode: null };
  if (!mode) throw new BadRequestException({ message: 'evolution_mode_needed' });
  return {};
}

type ResetKey = 'phone_number_id' | 'provider' | 'meta_app_id';

/**
 * Cached facts about a driver, a phone id or the credentials stop being true once that field
 * changes; a linked app supplies the token and app secret (docs/71 part 1).
 */
const RESETS: readonly (readonly [ResetKey, Partial<NumberPatch>])[] = [
  [
    'phone_number_id',
    { display_phone_e164: null, health: null, checked_at: null, evolution_sync: null },
  ],
  ['provider', { health: null, checked_at: null }],
  ['meta_app_id', { health: null, checked_at: null }],
];

/**
 * So a row never lies: a new phone id, provider or app link drops cached health; a role change
 * unsets is_default.
 */
export function numberPatch(before: NumberRow, body: Body): NumberPatch {
  const changed = RESETS.filter(([key]) => body[key] !== undefined && body[key] !== before[key]);
  const patch = changed.reduce<NumberPatch>(
    (acc, [, reset]) => ({ ...acc, ...reset }),
    { ...body, ...evolutionFields(before, body) },
  );
  const purposeChanged = body.purpose !== undefined && body.purpose !== before.purpose;
  if (before.is_default && (purposeChanged || body.enabled === false)) patch.is_default = false;
  return patch;
}
