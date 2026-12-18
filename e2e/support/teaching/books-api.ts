import { lessonRoomBookListSchema, type PageMarkInput, type SavePageMarks } from '@ab/shared';
import type { Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { API, bearer } from '../core/messages';
import { withSql } from '../core/schedule';

// The lesson books' calls as the room makes them (docs/74): the teacher's book list and the save
// of the book marks to the report, with the rows the save leaves.

/** Saved book marks of the lesson (lesson_page_marks). */
export async function savedPageMarkCount(lessonId: string): Promise<number> {
  const rows = await withSql(
    (sql) => sql<{ n: number }[]>`
    select count(*)::int as n from public.lesson_page_marks where lesson_id = ${lessonId}`,
  );
  return z.number().parse(rows[0]?.n);
}

type RingInput = Exclude<PageMarkInput, { kind: 'highlight' }>;
type MarkSpec = Pick<RingInput, 'book_id' | 'book_version' | 'page' | 'kind'> & {
  note?: string;
};

/** Rings at distinct spots of their page, each with the room's own mark id. */
export const pageMarks = (specs: MarkSpec[]): RingInput[] =>
  specs.map((m, i) => ({ id: randomUUID(), x: 0.2 + i * 0.1, y: 0.3, ...m }));

/** POST /lessons/:id/page-marks as the room's «save to the report» sends it; the HTTP status. */
export async function postPageMarks(
  page: Page,
  input: { lessonId: string; body: SavePageMarks },
): Promise<number> {
  const res = await page.request.post(`${API}/lessons/${input.lessonId}/page-marks`, {
    headers: await bearer(page),
    data: input.body,
  });
  return res.status();
}

/** GET /lessons/:id/books as the signed-in teacher: the titles the room's sheet would list. */
export async function roomBookTitles(page: Page, lessonId: string): Promise<string[]> {
  const res = await page.request.get(`${API}/lessons/${lessonId}/books`, {
    headers: await bearer(page),
  });
  if (!res.ok()) throw new Error(`lesson books: ${res.status()}`);
  return lessonRoomBookListSchema.parse(await res.json()).books.map((b) => b.title);
}
