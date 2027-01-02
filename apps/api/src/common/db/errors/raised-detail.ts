import { z } from 'zod';

const PARTS = 2;
const detailSchema = z
  .string()
  .transform((text) => text.split('|').map((part) => part || null))
  .pipe(z.array(z.string().nullable()).length(PARTS))
  .transform(([student_id = null, starts_at = null]) => ({ student_id, starts_at }))
  .pipe(
    z.object({
      student_id: z.string().nullable(),
      starts_at: z.iso.datetime({ offset: true }).nullable(),
    }),
  );

type RaisedDetail = z.infer<typeof detailSchema>;

/** What a refusal's `detail` names (`student|instant`, either may be empty); null: unreadable. */
export function raisedDetail(details: unknown): RaisedDetail | null {
  return detailSchema.safeParse(details).data ?? null;
}
