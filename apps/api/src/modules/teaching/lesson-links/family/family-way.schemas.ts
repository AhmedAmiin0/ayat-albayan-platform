import { z } from 'zod';

/** How a family enters: our classroom, the lesson's stored link, or no way in. */
const FAMILY_WAYS = ['classroom', 'link', 'none'] as const;
const familyWaySchema = z.enum(FAMILY_WAYS);
export type FamilyWay = z.infer<typeof familyWaySchema>;
