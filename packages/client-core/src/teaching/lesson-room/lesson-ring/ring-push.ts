import { ringPushDataSchema, type RingPushData } from '@ab/shared';

/** A tapped or received push's data when it is a ring, else null. */
export const ringTapOf = (data: unknown): RingPushData | null => {
  const parsed = ringPushDataSchema.safeParse(data);
  return parsed.success ? parsed.data : null;
};
