import { normalizeArabic } from '@ab/core';
import type { Page } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { extractText } from 'unpdf';
import { z } from 'zod';
import { expect } from '../core/fixtures';
import { withSql } from '../core/schedule';
import { reportRow } from '../reporting/teacher-extra';
import { REPORT } from './mushaf';

// The word marks on their way to the report: the saved rows, the report form's list and the PDF.

const PDF_WAIT = { timeout: 150_000, intervals: [1_000, 2_000, 5_000] };

/** Saved word marks of the lesson (lesson_word_marks). */
export async function savedMarkCount(lessonId: string): Promise<number> {
  const rows = await withSql(
    (sql) => sql<{ n: number }[]>`
    select count(*)::int as n from public.lesson_word_marks where lesson_id = ${lessonId}`,
  );
  return z.number().parse(rows[0]?.n);
}

/** The report form's marked words. */
export function reportMarks(page: Page) {
  const list = page.getByTestId(REPORT.list);
  const item = (key: string) => list.locator(`[data-testid="${REPORT.item}"][data-key="${key}"]`);
  return {
    list,
    items: list.getByTestId(REPORT.item),
    item,
    remove: (key: string) => item(key).getByTestId(REPORT.remove),
  };
}

/**
 * The text of the lesson's rendered PDF, normalised for matching: Chromium prints Arabic with
 * shaped glyphs, so the extracted text is folded back (NFKC) and stripped of marks and spaces.
 */
export async function reportPdfText(lessonId: string): Promise<string> {
  await expect.poll(async () => (await reportRow(lessonId)).pdf_status, PDF_WAIT).toBe('ready');
  const path = z.string().parse((await reportRow(lessonId)).pdf_path);
  const url = z.string().parse(process.env.SUPABASE_URL);
  const key = z.string().parse(process.env.SUPABASE_SERVICE_ROLE_KEY);
  const storage = createClient(url, key, { auth: { persistSession: false } }).storage;
  const { data, error } = await storage.from('reports').download(path);
  if (error) throw new Error(`pdf download: ${error.message}`);
  const bytes = new Uint8Array(await data.arrayBuffer());
  const { text } = await extractText(bytes, { mergePages: true });
  return matchable(text);
}

/** Folded and normalised text, without spaces, for substring checks. */
const matchable = (text: string): string =>
  normalizeArabic(text.normalize('NFKC')).replaceAll(String.fromCharCode(0), '').replace(/\s/g, '');

/**
 * Does the extracted PDF text hold `text`? The PDF stores shaped Arabic in visual order, so a
 * line may come out reversed; both orders count.
 */
export const pdfHas = (pdf: string, text: string): boolean => {
  const want = matchable(text);
  return pdf.includes(want) || pdf.includes(want.split('').reverse().join(''));
};
