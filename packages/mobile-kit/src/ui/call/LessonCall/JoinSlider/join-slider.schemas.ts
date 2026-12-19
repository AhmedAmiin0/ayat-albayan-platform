import { z } from 'zod';

export const textDirSchema = z.enum(['rtl', 'ltr']);
export type TextDir = z.infer<typeof textDirSchema>;

/** The translateX sign of the inline end: the slide's direction. */
export const endSignSchema = z.union([z.literal(1), z.literal(-1)]);
export type EndSign = z.infer<typeof endSignSchema>;
