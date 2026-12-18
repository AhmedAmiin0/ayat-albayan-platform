import { z } from 'zod';

/** Why «uploaded» refuses the stored file; each is also the book's failure reason key. */
const FILE_REFUSALS = ['missing', 'tooLarge', 'notPdf'] as const;
export const fileRefusal = z.enum(FILE_REFUSALS);
export type FileRefusal = z.infer<typeof fileRefusal>;
