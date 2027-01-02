import { z } from 'zod';
import { raisedDetail } from '@/common/db/errors';

export const placeChangeSchema = z.object({
  lessons: z.array(z.string()),
  replayed: z.boolean(),
});
export type PlaceChange = z.infer<typeof placeChangeSchema>;

/** last_student's detail names the lesson to cancel first; nothing when it cannot be read. */
export function aloneAt(details: unknown): { startsAt?: string } {
  const at = raisedDetail(details)?.starts_at;
  return at ? { startsAt: new Date(at).toISOString() } : {};
}
