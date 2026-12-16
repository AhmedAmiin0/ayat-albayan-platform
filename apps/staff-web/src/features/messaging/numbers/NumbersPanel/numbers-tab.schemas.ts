import { z } from 'zod';

export const NUMBERS_TABS = ['numbers', 'apps'] as const;
export const numbersTabSchema = z.enum(NUMBERS_TABS);
export type NumbersTab = z.infer<typeof numbersTabSchema>;
