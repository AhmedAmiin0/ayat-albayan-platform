import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PdfToolError } from '@/modules/messaging/inbox/files/pdf/pdf-render';
import { BookRenderJob } from '@/modules/teaching/student-recordings/lesson-books/render/book-render.job';
import type { RenderOutcome } from '@/modules/teaching/student-recordings/lesson-books/render';
import { BOOK, fakeSandbox, PDF_SHA, SOURCE } from './render.fakes';

const READY: RenderOutcome = { status: 'ready', pageCount: 3, filesPath: 'x' };
const CLAIM = { id: BOOK, version: PDF_SHA, sourcePath: SOURCE };

function job() {
  const repo = {
    hasWork: vi.fn(async () => true),
    queuedIds: vi.fn(async () => [BOOK]),
    claim: vi.fn(async (): Promise<typeof CLAIM | null> => CLAIM),
    finish: vi.fn(async () => undefined),
    release: vi.fn(async () => undefined),
  };
  const renderer = { render: vi.fn(async (): Promise<RenderOutcome> => READY) };
  const sandbox = fakeSandbox();
  const settings = { read: vi.fn(async () => ({ books_max_mb: 60, books_max_pages: 400 })) };
  const j = new BookRenderJob(repo as never, renderer as never, sandbox, settings as never);
  return { j, repo, renderer, sandbox };
}

describe('BookRenderJob (books.render, key book:<id>:<version>)', () => {
  let t: ReturnType<typeof job>;
  beforeEach(() => {
    t = job();
  });

  it('claims each queued book, renders it once and records how it ended', async () => {
    expect(await t.j.runOnce()).toEqual({ ready: 1, failed: 0, retry: 0, skipped: 0 });
    expect(t.renderer.render).toHaveBeenCalledWith({ claim: CLAIM, maxPages: 400 });
    expect(t.repo.finish).toHaveBeenCalledWith(
      { id: BOOK, version: PDF_SHA },
      expect.objectContaining({ outcome: READY }),
    );
  });

  it('a repeat changes nothing: a ready book is no longer queued or claimable', async () => {
    t.repo.hasWork.mockResolvedValueOnce(false);
    expect(await t.j.runOnce()).toEqual({ ready: 0, failed: 0, retry: 0, skipped: 0 });
    t.repo.claim.mockResolvedValueOnce(null);
    expect(await t.j.runOnce()).toEqual({ ready: 0, failed: 0, retry: 0, skipped: 1 });
    expect(t.renderer.render).not.toHaveBeenCalled();
  });

  it('a failed render is recorded as failed with its reason', async () => {
    t.renderer.render.mockResolvedValueOnce({ status: 'failed', reason: 'r' });
    expect(await t.j.runOnce()).toMatchObject({ failed: 1 });
  });

  it('a busy or absent sandbox releases the claim for the next run, never failed', async () => {
    t.renderer.render.mockRejectedValueOnce(new PdfToolError('busy'));
    expect(await t.j.runOnce()).toMatchObject({ retry: 1, failed: 0 });
    expect(t.repo.release).toHaveBeenCalledWith(BOOK);
    expect(t.repo.finish).not.toHaveBeenCalled();
  });

  it('no sandbox to ask: nothing is claimed or downloaded', async () => {
    vi.mocked(t.sandbox.ready).mockResolvedValueOnce(false);
    expect(await t.j.runOnce()).toEqual({ ready: 0, failed: 0, retry: 0, skipped: 0 });
    expect(t.repo.claim).not.toHaveBeenCalled();
  });

  it('a database error ends the run quietly (the next tick tries again)', async () => {
    t.repo.hasWork.mockRejectedValueOnce(new Error('db down'));
    await expect(t.j.runOnce()).resolves.toEqual({ ready: 0, failed: 0, retry: 0, skipped: 0 });
  });
});
