import { z } from 'zod';
import { seenText } from './seen-text';

const AYAH_BRACKETS = /[\uFD3E\uFD3F]/;

/** Typed text holds no ayah: the Quran comes from the page files only, by its key. */
export const typedText = (max: number): z.ZodString =>
  z
    .string()
    .normalize('NFC')
    .trim()
    .max(max)
    .refine((typed) => seenText(typed).trim() !== '', 'blank')
    .refine((typed) => !AYAH_BRACKETS.test(typed), 'use_ayah_button');
