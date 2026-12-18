import type { Browser } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { withSql } from '../core/schedule';
import { bookVersion } from './book-pdf';

// The lesson books' rows and files without the render job: the e2e stack has no PDF sandbox
// (ayat-pdf runs only in the API image), so an uploaded book stays «processing» there. These
// helpers write what books.render writes (page and thumb JPEGs, manifest.json, the ready row),
// only while the row still waits, so a stack with the sandbox keeps the job's own result.

const BUCKET = 'lesson-books';
const PAGE = { w: 420, h: 595 } as const;

const env = (name: string): string => z.string().min(1).parse(process.env[name]);
const storage = () =>
  createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false },
  }).storage.from(BUCKET);

const bookRowSchema = z.object({
  id: z.uuid(),
  status: z.enum(['processing', 'ready', 'failed']),
  version: z.string().nullable(),
  page_count: z.number().nullable(),
  source_path: z.string().nullable(),
  render_queued_at: z.date().nullable(),
  audience: z.string(),
  enabled: z.boolean(),
});
type BookRow = z.infer<typeof bookRowSchema>;

/** The library row of the book titled `title` (the newest one). */
export async function bookByTitle(title: string): Promise<BookRow> {
  const rows = await withSql(
    (sql) => sql`
    select id, status, version, page_count, source_path, render_queued_at, audience, enabled
    from public.lesson_books where title = ${title} order by created_at desc limit 1`,
  );
  return bookRowSchema.parse(rows[0]);
}

/** The teachers a book is assigned to. */
export async function bookTeachers(bookId: string): Promise<string[]> {
  const rows = await withSql(
    (sql) => sql<{ teacher_id: string }[]>`
    select teacher_id from public.lesson_book_teachers where book_id = ${bookId}`,
  );
  return rows.map((r) => r.teacher_id);
}

/** One JPEG per page, drawn by the browser: a plain page with its number. */
async function pageImages(browser: Browser, pages: number): Promise<Buffer[]> {
  const page = await browser.newPage({ viewport: { width: PAGE.w, height: PAGE.h } });
  const shots: Buffer[] = [];
  for (let n = 1; n <= pages; n += 1) {
    await page.setContent(`<body style="margin:0;background:#fffdf5;font:64px serif">
      <p style="margin:0;padding:200px 0;text-align:center">${n}</p></body>`);
    shots.push(await page.screenshot({ type: 'jpeg', quality: 70 }));
  }
  await page.close();
  return shots;
}

async function put(path: string, body: Buffer, contentType: string): Promise<void> {
  const { error } = await storage().upload(path, body, { contentType, upsert: true });
  if (error) throw new Error(`book file ${path}: ${error.message}`);
}

/** The files root next to the stored source (it carries the store's marker, if any). */
const rootOf = (book: BookRow): string =>
  z
    .string()
    .parse(book.source_path)
    .replace(/\/source\.pdf$/, '');

/**
 * Ends the render of a queued book as books.render does: pages, thumbs and manifest under
 * <id>/<version>, then ready with its page count. A book no longer processing is left as it is.
 */
export async function finishRender(
  browser: Browser,
  input: { title: string; pages: number },
): Promise<BookRow> {
  const book = await bookByTitle(input.title);
  const version = z.string().parse(book.version);
  const root = rootOf(book);
  const images = await pageImages(browser, input.pages);
  for (const [i, jpg] of images.entries()) {
    await put(`${root}/pages/${i + 1}.jpg`, jpg, 'image/jpeg');
    await put(`${root}/thumbs/${i + 1}.jpg`, jpg, 'image/jpeg');
  }
  const manifest = { v: 1, version, pages: images.map(() => PAGE) };
  await put(`${root}/manifest.json`, Buffer.from(JSON.stringify(manifest)), 'application/json');
  await withSql(
    (sql) => sql`
    update public.lesson_books set status = 'ready', page_count = ${images.length},
      files_path = ${root}, render_claimed_at = null, updated_at = now()
    where id = ${book.id} and status = 'processing'`,
  );
  return bookByTitle(input.title);
}

interface SeededBook {
  id: string;
  version: string;
}

/** A book open to every teacher, as an upload leaves it: queued, its source path stored. */
async function seedQueuedBook(title: string): Promise<SeededBook> {
  const version = bookVersion(Buffer.from(`${title}:${Date.now()}`));
  const rows = await withSql(
    (sql) => sql<{ id: string }[]>`
    with b as (select gen_random_uuid() as id)
    insert into public.lesson_books (id, title, version, audience, source_path, render_queued_at)
    select b.id, ${title}, ${version}, 'all_teachers', b.id || '/' || ${version} || '/source.pdf',
      now()
    from b returning id`,
  );
  return { id: z.uuid().parse(rows[0]?.id), version };
}

/** A ready book of `pages` pages open to every teacher, its page files in the bucket. */
export async function seedRenderedBook(
  browser: Browser,
  input: { title: string; pages: number },
): Promise<SeededBook> {
  const book = await seedQueuedBook(input.title);
  await finishRender(browser, input);
  return book;
}

/** The library switch, as the admin's row sets it. */
export async function setBookEnabled(bookId: string, enabled: boolean): Promise<void> {
  await withSql(
    (sql) => sql`
    update public.lesson_books set enabled = ${enabled}, updated_at = now() where id = ${bookId}`,
  );
}
