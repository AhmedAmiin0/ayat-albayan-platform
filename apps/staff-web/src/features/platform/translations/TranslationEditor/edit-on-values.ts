import { z } from 'zod';

const editOnValuesSchema = z.object({
  status: z.literal(409),
  body: z.object({ code: z.literal('edit_on_values') }),
});

/** 409 `edit_on_values`: an ar override on a registry hint key, edited on the values page. */
export const isEditOnValues = (error: unknown): boolean =>
  editOnValuesSchema.safeParse(error).success;
