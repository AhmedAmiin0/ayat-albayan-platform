import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { RenderRepo } from '@/modules/teaching/student-recordings/lesson-books/render/render.repo';
import { BOOK, PDF_SHA, SOURCE } from './render.fakes';

const STALE = new Date('2026-12-20T08:45:00Z');
const NOW = new Date('2026-12-20T09:00:00Z');

describe('RenderRepo: the queue is the lesson_books row', () => {
  it('idle: one cheap read of an uploaded, processing book', async () => {
    const { db, calls } = fakeDb({ lesson_books: [{ data: [] }] });
    expect(await new RenderRepo(db).hasWork()).toBe(false);
    const filters = calls.filter((c) => ['eq', 'not', 'limit'].includes(c.method));
    expect(filters.map((c) => c.args)).toEqual([
      ['status', 'processing'],
      ['render_queued_at', 'is', null],
      [1],
    ]);
  });

  it('claims a queued book not held by a live claim, with its version and source', async () => {
    const row = { id: BOOK, version: PDF_SHA, source_path: SOURCE };
    const { db, argsOf } = fakeDb({ lesson_books: [{ data: row }] });
    const claim = await new RenderRepo(db).claim(BOOK, { now: NOW, staleBefore: STALE });
    expect(claim).toEqual({ id: BOOK, version: PDF_SHA, sourcePath: SOURCE });
    expect(argsOf('lesson_books', 'update')).toEqual([{ render_claimed_at: NOW.toISOString() }]);
    expect(argsOf('lesson_books', 'or')).toEqual([
      `render_claimed_at.is.null,render_claimed_at.lt.${STALE.toISOString()}`,
    ]);
  });

  it('a book another worker holds, or no longer processing, is not claimed', async () => {
    const { db } = fakeDb({ lesson_books: [{ data: null }] });
    expect(await new RenderRepo(db).claim(BOOK, { now: NOW, staleBefore: STALE })).toBeNull();
  });

  it('ends ready with its page count and files, only while still processing', async () => {
    const { db, argsOf, calls } = fakeDb({ lesson_books: [{ data: null }] });
    const outcome = {
      status: 'ready',
      pageCount: 3,
      filesPath: `minio:${BOOK}/${PDF_SHA}`,
    } as const;
    await new RenderRepo(db).finish({ id: BOOK, version: PDF_SHA }, { outcome, now: NOW });
    expect(argsOf('lesson_books', 'update')?.[0]).toEqual({
      status: 'ready',
      page_count: 3,
      files_path: `minio:${BOOK}/${PDF_SHA}`,
      failure_reason: null,
      render_claimed_at: null,
      updated_at: NOW.toISOString(),
    });
    expect(calls.filter((c) => c.method === 'eq').map((c) => c.args)).toEqual([
      ['id', BOOK],
      ['version', PDF_SHA],
      ['status', 'processing'],
    ]);
  });

  it('ends failed with its reason', async () => {
    const { db, argsOf } = fakeDb({ lesson_books: [{ data: null }] });
    const outcome = { status: 'failed', reason: 'الملف محمي أو تالف' } as const;
    await new RenderRepo(db).finish({ id: BOOK, version: PDF_SHA }, { outcome, now: NOW });
    expect(argsOf('lesson_books', 'update')?.[0]).toMatchObject({
      status: 'failed',
      failure_reason: 'الملف محمي أو تالف',
      render_claimed_at: null,
    });
  });

  it('fails only rows still waiting for their file since before the cut-off', async () => {
    const { db, argsOf, calls } = fakeDb({ lesson_books: [{ data: null }] });
    const input = { before: STALE, reason: 'لم يصل الملف', now: NOW };
    await new RenderRepo(db).failAbandoned(input);
    expect(argsOf('lesson_books', 'update')).toEqual([
      { status: 'failed', failure_reason: 'لم يصل الملف', updated_at: NOW.toISOString() },
    ]);
    const filters = calls.filter((c) => ['eq', 'is', 'lt'].includes(c.method));
    expect(filters.map((c) => [c.method, ...c.args])).toEqual([
      ['eq', 'status', 'processing'],
      ['is', 'render_queued_at', null],
      ['lt', 'created_at', STALE.toISOString()],
    ]);
  });

  it('a release leaves it queued for the next run', async () => {
    const { db, argsOf } = fakeDb({ lesson_books: [{ data: null }] });
    await new RenderRepo(db).release(BOOK);
    expect(argsOf('lesson_books', 'update')).toEqual([{ render_claimed_at: null }]);
  });
});
