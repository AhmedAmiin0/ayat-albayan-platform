import { studentWomanFilterSchema } from '@ab/shared';
import { z } from 'zod';
import { SORT_CHOICES } from '@/students/list/student-filters';

const text = z.string().catch('');

/** The list's filters as they stand in its route; a missing or broken value is no filter. */
export const routeFiltersSchema = z.object({
  status: text,
  teacher: text,
  program: text,
  package: text,
  weekly: text,
  tz: text,
  woman: z.union([studentWomanFilterSchema, z.literal('')]).catch(''),
  sort: z.enum(SORT_CHOICES).catch('newest'),
});
