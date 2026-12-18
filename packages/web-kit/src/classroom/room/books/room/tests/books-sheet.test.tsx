import { aRoomBook, BOOK_ID, VERSION } from '@ab/client-core/books/testing';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { bookSent, openBookRoom } from '@ab/web-kit/classroom/room/books/testing/book-room.fixture';

const S = t.bookRoom.sheet;
const openSheet = () => fireEvent.click(screen.getByTestId('books-button'));
const many = Array.from({ length: 9 }, (_, i) =>
  aRoomBook({
    id: `00000000-0000-4000-8000-00000000000${i}`,
    title: i === 4 ? 'نور البيان' : `ورقة ${i}`,
    created_at: `2026-12-0${i + 1}T10:00:00.000Z`,
  }),
);

describe("the teacher's «الكتب» sheet", () => {
  it('lists the Quran first, then the books, and shares the one picked', async () => {
    const { client } = openBookRoom({ role: 'teacher' });
    expect(screen.queryByTestId('mushaf-share')).toBeNull();
    openSheet();
    const dialog = screen.getByRole('dialog', { name: S.title });
    const list = await within(dialog).findByTestId('books-sheet-list');
    const first = within(dialog)
      .getAllByRole('button')
      .find((b) => b.textContent !== '');
    expect(first?.textContent).toContain(S.quran);
    fireEvent.click(within(list).getByRole('button', { name: /نور البيان/ }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(bookSent(client)).toContainEqual({ t: 'open', b: BOOK_ID, v: VERSION, p: 1 });
    expect(await screen.findByTestId('book-stage')).toBeTruthy();
  });

  it('picking the book already shown keeps its page for everyone', async () => {
    const { client } = openBookRoom({ role: 'teacher' });
    openSheet();
    fireEvent.click(await screen.findByRole('button', { name: /نور البيان/ }));
    await screen.findByTestId('book-page-image');
    fireEvent.click(screen.getByTestId('book-next'));
    await waitFor(() => expect(screen.getByTestId('book-stage').dataset.page).toBe('2'));
    openSheet();
    // The stage's title chip carries the open book's name too: pick inside the sheet.
    const list = await within(screen.getByRole('dialog')).findByTestId('books-sheet-list');
    fireEvent.click(within(list).getByRole('button', { name: /نور البيان/ }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByTestId('book-stage').dataset.page).toBe('2');
    expect(bookSent(client).filter((m) => m?.t === 'open')).toHaveLength(1);
  });

  it('the Quran opens the shared mushaf page', async () => {
    openBookRoom({ role: 'teacher' });
    openSheet();
    fireEvent.click(await screen.findByTestId('books-sheet-quran'));
    expect(await screen.findByTestId('mushaf-stage')).toBeTruthy();
  });

  it('leaves the Quran out while the mushaf switch is off', async () => {
    openBookRoom({ role: 'teacher', mushaf: { enabled: false } });
    openSheet();
    await screen.findByTestId('books-sheet-list');
    expect(screen.queryByTestId('books-sheet-quran')).toBeNull();
  });

  it('shows a search field past eight books, most recent first', async () => {
    openBookRoom({ role: 'teacher', list: many });
    openSheet();
    const list = await screen.findByTestId('books-sheet-list');
    expect(within(list).getAllByRole('button')[0]?.textContent).toContain('ورقة 8');
    const search = screen.getByRole('searchbox', { name: S.search });
    fireEvent.change(search, { target: { value: 'نور' } });
    const titles = within(list)
      .getAllByRole('button')
      .map((b) => b.textContent);
    expect(titles).toHaveLength(1);
    expect(titles[0]).toContain('نور البيان');
  });

  it('no search field with eight books or fewer, and an empty list says so', async () => {
    openBookRoom({ role: 'teacher', list: [] });
    openSheet();
    expect(await screen.findByText(S.empty)).toBeTruthy();
    expect(screen.queryByRole('searchbox')).toBeNull();
  });

  it('offers «رفع ملف PDF» only with books.upload_own', async () => {
    const { view } = openBookRoom({ role: 'teacher' });
    openSheet();
    await screen.findByTestId('books-sheet-list');
    expect(screen.queryByTestId('books-upload')).toBeNull();
    view.unmount();
    openBookRoom({ role: 'teacher', books: { canUpload: true } });
    openSheet();
    const upload = screen.getByTestId('books-upload');
    expect(within(upload).getByText(t.bookRoom.upload.pick)).toBeTruthy();
  });

  it('is hidden while the switch is off: the mushaf keeps its own button', () => {
    openBookRoom({ role: 'teacher', books: { enabled: false } });
    expect(screen.queryByTestId('books-button')).toBeNull();
    expect(screen.getByTestId('mushaf-share')).toBeTruthy();
  });

  it('a student, a guardian and a Meet lesson never get it', () => {
    for (const role of ['guest', 'guardian'] as const) {
      const { view } = openBookRoom({ role });
      expect(screen.queryByTestId('books-button')).toBeNull();
      view.unmount();
    }
    openBookRoom({ role: 'teacher', meet: true });
    expect(screen.queryByTestId('books-button')).toBeNull();
  });
});
