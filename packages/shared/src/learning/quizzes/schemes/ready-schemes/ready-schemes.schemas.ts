import { z } from 'zod';

export const readySchemeKey = z.enum([
  'basic',
  'quran_basic',
  'quran_tajweed',
  'quran_four_places',
  'quran_young',
]);
export type ReadySchemeKey = z.infer<typeof readySchemeKey>;
