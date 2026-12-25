import { HR_SWITCH_KEYS, hrAnyPartOn } from '@ab/settings';
import { z } from 'zod';
import type { ConfigRow } from '@/common/configuration/config-store/config-store.types';
import { decodeAll } from '@/common/configuration/config-store/store/config-decode';

const switchesSchema = z.record(z.enum(HR_SWITCH_KEYS), z.boolean());

/**
 * Whether any part of the staff module is live by the stored rows themselves: the store imports no
 * consumer module (docs/26 §2e), so it asks no gate.
 */
export function anyStaffPartOn(rows: readonly ConfigRow[]): boolean {
  const all = decodeAll(rows);
  return hrAnyPartOn(
    switchesSchema.parse(Object.fromEntries(HR_SWITCH_KEYS.map((key) => [key, all[key]]))),
  );
}
