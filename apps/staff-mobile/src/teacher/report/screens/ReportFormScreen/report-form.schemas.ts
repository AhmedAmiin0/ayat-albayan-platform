import { z } from 'zod';

const param = z.string().optional().catch(undefined);

/** `student`: whose form opens first. A link without it still opens the lesson's form. */
export const reportFormParams = z.object({ lessonId: z.string().catch(''), student: param });
