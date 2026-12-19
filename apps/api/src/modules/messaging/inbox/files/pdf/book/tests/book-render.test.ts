import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { describe, expect, it } from 'vitest';
import { bookPageCount, renderBookPage } from '@/modules/messaging/inbox/files/pdf/book';
import type { PdfExit, PdfRun } from '@/modules/messaging/inbox/files/pdf/pdf-render';
import { jpegOf } from './jpeg.test-util';

// A fake poppler: the real binaries run only in the image's smoke step (apps/api/Dockerfile).
const PDF = new TextEncoder().encode('%PDF-1.4 fake');
const exit = (over: Partial<PdfExit> = {}): PdfExit => ({
  code: 0,
  stdout: '',
  timedOut: false,
  ...over,
});
const last = (args: readonly string[]) => args.at(-1) ?? '';

/** pdftoppm writes <out>.jpg of the width asked (-scale-to-x), unless `code` says it failed. */
function fakeToppm(code: number | null = 0) {
  const runs: string[][] = [];
  const run: PdfRun = async (_tool, args) => {
    runs.push([...args]);
    const width = Number(args[args.indexOf('-scale-to-x') + 1]);
    if (code === 0) await writeFile(`${last(args)}.jpg`, jpegOf({ w: width, h: width * 2 }));
    return exit({ code });
  };
  return { run, runs };
}

describe('bookPageCount (pdfinfo)', () => {
  const info =
    (out: PdfExit): PdfRun =>
    async () =>
      out;

  it('the page count of an open file', async () => {
    await expect(bookPageCount(PDF, info(exit({ stdout: 'Pages:   3\n' })))).resolves.toBe(3);
  });

  it('locked or broken: 0, which the job ends as failed', async () => {
    const locked = exit({ stdout: 'Encrypted:      yes\nPages:   3\n' });
    for (const out of [locked, exit({ code: 1 }), exit({ code: 3 })]) {
      await expect(bookPageCount(PDF, info(out))).resolves.toBe(0);
    }
  });

  it('a crash may pass next time: failed', async () => {
    await expect(bookPageCount(PDF, info(exit({ code: 99 })))).rejects.toMatchObject({
      reason: 'failed',
    });
  });
});

describe('renderBookPage (pdftoppm, one page at a time)', () => {
  it('renders the page at 1280 px and its thumbnail at 320 px, with the page size', async () => {
    const { run, runs } = fakeToppm();
    const page = await renderBookPage(PDF, { page: 7, run });
    expect([page.w, page.h, page.jpg.length > 0, page.thumb.length > 0]).toEqual([
      1280,
      2560,
      true,
      true,
    ]);
    expect(runs.map((a) => [a[4], a[8], a[10]])).toEqual([
      ['1280', '7', '7'],
      ['320', '7', '7'],
    ]);
    expect(existsSync(dirname(last(runs[0] ?? [])))).toBe(false);
  });

  it('pdftoppm failing or writing nothing is failed', async () => {
    await expect(renderBookPage(PDF, { page: 1, run: fakeToppm(1).run })).rejects.toMatchObject({
      reason: 'failed',
    });
    const silent: PdfRun = async () => exit();
    await expect(renderBookPage(PDF, { page: 1, run: silent })).rejects.toMatchObject({
      reason: 'failed',
    });
  });
});
