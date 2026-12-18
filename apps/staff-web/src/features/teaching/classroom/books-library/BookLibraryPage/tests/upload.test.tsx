import { fireEvent, screen, within } from '@testing-library/react';
import { BOOK_MAX_MB_CEILING } from '@ab/shared';
import { aLibraryBook } from '@ab/shared/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { libraryApi, showLibrary } from './library.fixture';

const upload = vi.hoisted(() => vi.fn());
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => libraryApi.call(request),
}));
vi.mock('@/lib/storage/upload-slot', () => ({ uploadSigned: upload }));

const w = t.bookLibrary;
const d = w.uploadDialog;
const BOOK = aLibraryBook().build();
const MiB = 1024 * 1024;
const signed = {
  bucket: 'lesson-books',
  path: `${BOOK.id}/v/source.pdf`,
  token: 't',
  signed_url: 'u',
};

const fileOf = (opts: { name: string; type: string; size?: number }) => {
  const file = new File(['%PDF-1.4 test'], opts.name, { type: opts.type });
  if (opts.size) Object.defineProperty(file, 'size', { value: opts.size });
  return file;
};

async function openDialog() {
  showLibrary([]);
  fireEvent.click((await screen.findAllByRole('button', { name: w.upload }))[0] ?? document.body);
  return within(await screen.findByRole('dialog', { name: d.title }));
}

const pick = (dialog: ReturnType<typeof within>, file: File) =>
  fireEvent.change(dialog.getByLabelText(d.pick), { target: { files: [file] } });

describe('«رفع كتاب»', () => {
  afterEach(() => {
    libraryApi.reset();
    upload.mockReset();
  });

  it('refuses a file that is not a PDF before any request', async () => {
    const dialog = await openDialog();
    pick(dialog, fileOf({ name: 'صورة.png', type: 'image/png' }));
    expect(await dialog.findByText(d.problem.type)).toBeTruthy();
    expect(dialog.getByRole('button', { name: d.submit })).toHaveProperty('disabled', true);
    expect(libraryApi.writes()).toEqual([]);
  });

  it('refuses a PDF over books_max_mb before any request', async () => {
    const dialog = await openDialog();
    pick(dialog, fileOf({ name: 'كبير.pdf', type: 'application/pdf', size: (BOOK_MAX_MB_CEILING + 1) * MiB }));
    const cap = String(BOOK_MAX_MB_CEILING);
    expect(await dialog.findByText(d.problem.too_large.replace('{n}', cap))).toBeTruthy();
    expect(libraryApi.writes()).toEqual([]);
    expect(upload).not.toHaveBeenCalled();
  });

  it('signs, uploads and says uploaded, then shows the book is processing', async () => {
    libraryApi.onWrite(async ({ path }) =>
      path === '/books/upload-url' ? { book: BOOK, upload: signed } : BOOK,
    );
    upload.mockResolvedValue({ error: null });
    const dialog = await openDialog();
    pick(dialog, fileOf({ name: 'نور البيان.pdf', type: 'application/pdf' }));
    expect(dialog.getByLabelText(d.titleLabel)).toHaveProperty('value', 'نور البيان');
    fireEvent.click(dialog.getByRole('button', { name: d.submit }));
    expect(await dialog.findByText(d.stage.processing)).toBeTruthy();
    const [slot, uploaded] = libraryApi.writes();
    expect(slot).toMatchObject({ method: 'POST', path: '/books/upload-url' });
    expect(slot?.body).toMatchObject({ title: 'نور البيان', size: 13 });
    expect(uploaded).toMatchObject({ method: 'POST', path: `/books/${BOOK.id}/uploaded` });
    expect(upload).toHaveBeenCalledWith(
      signed,
      expect.objectContaining({ contentType: 'application/pdf' }),
    );
  });

  it('says the upload failed when the storage refused it', async () => {
    libraryApi.onWrite(async () => ({ book: BOOK, upload: signed }));
    upload.mockResolvedValue({ error: new Error('refused') });
    const dialog = await openDialog();
    pick(dialog, fileOf({ name: 'a.pdf', type: 'application/pdf' }));
    fireEvent.click(dialog.getByRole('button', { name: d.submit }));
    expect(await dialog.findByText(d.problem.failed)).toBeTruthy();
    expect(libraryApi.writes()).toHaveLength(1);
  });
});
