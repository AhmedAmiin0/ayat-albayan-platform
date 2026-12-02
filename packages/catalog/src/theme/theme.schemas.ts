import { z } from 'zod';

/** A user's saved theme choice; auto follows the device. */
export const themePrefSchema = z.enum(['auto', 'light', 'dark']);
export type ThemePref = z.infer<typeof themePrefSchema>;
