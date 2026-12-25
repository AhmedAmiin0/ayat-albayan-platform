import { LOCALES } from '@ab/core';
import { z } from 'zod';

// profiles.locale is the login's language on every app; the apps switch when it differs.

/** PATCH /me/locale: the body. */
export const localeUpdateSchema = z.strictObject({ locale: z.enum(LOCALES) });
export type LocaleUpdate = z.infer<typeof localeUpdateSchema>;

/** Its answer: the language as saved. */
export const localeAnswerSchema = z.object(localeUpdateSchema.shape);
