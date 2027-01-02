import { id } from '@ab/core';
import { z } from 'zod';

/** `?student=`: whose form opens first. A link without it, or with a broken one, still opens. */
export const reportFormSearch = z.object({ student: id().optional().catch(undefined) });
