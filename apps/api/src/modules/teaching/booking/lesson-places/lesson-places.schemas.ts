import { z } from 'zod';

export const placeChangeSchema = z.object({
  lessons: z.array(z.string()),
  replayed: z.boolean(),
});
export type PlaceChange = z.infer<typeof placeChangeSchema>;
