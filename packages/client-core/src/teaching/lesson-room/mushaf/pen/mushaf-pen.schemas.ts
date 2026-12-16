import { z } from 'zod';

/** The page tools in the order the teacher's panel lists them (docs/73 canvas). */
export const MUSHAF_TOOLS = ['mistake', 'tajweed', 'note', 'shade', 'erase', 'point'] as const;
export const mushafTool = z.enum(MUSHAF_TOOLS);
export type MushafTool = z.infer<typeof mushafTool>;
