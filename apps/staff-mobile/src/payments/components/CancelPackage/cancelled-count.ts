import { z } from 'zod';

// The admin route answers `cancelled_lessons`, the sales routes `cancelledLessons`.
const answerSchema = z.object({
  cancelled_lessons: z.number().int().min(0).optional(),
  cancelledLessons: z.number().int().min(0).optional(),
});

export function cancelledCount(answer: unknown): number {
  const parsed = answerSchema.safeParse(answer);
  return parsed.success ? (parsed.data.cancelled_lessons ?? parsed.data.cancelledLessons ?? 0) : 0;
}
