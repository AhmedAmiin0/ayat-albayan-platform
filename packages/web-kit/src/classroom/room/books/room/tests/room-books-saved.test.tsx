import { BOOK_ID, LESSON_ID, VERSION } from '@ab/client-core/books/testing';
import { lessonRoomName } from '@ab/schedule';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { memoryStorage } from '@ab/web-kit/classroom/room/mushaf/testing/mushaf-room.fixture';
import { bookSent, openBookRoom } from '@ab/web-kit/classroom/room/books/testing/book-room.fixture';

const SAVED = `book:${lessonRoomName(LESSON_ID)}`;

async function teacherOnPage2(storage: ReturnType<typeof memoryStorage>) {
  const room = openBookRoom({ role: 'teacher', books: { storage } });
  fireEvent.click(screen.getByTestId('books-button'));
  fireEvent.click(await screen.findByRole('button', { name: /نور البيان/ }));
  await screen.findByTestId('book-page-image');
  fireEvent.click(screen.getByTestId('book-next'));
  await waitFor(() => expect(screen.getByTestId('book-stage').dataset.page).toBe('2'));
  return room;
}

describe("the teacher's shared book across a reload", () => {
  it('a reloaded teacher comes back to the book and page and pushes them to the room', async () => {
    const storage = memoryStorage();
    (await teacherOnPage2(storage)).view.unmount();
    const { client } = openBookRoom({ role: 'teacher', books: { storage } });
    expect((await screen.findByTestId('book-stage')).dataset.page).toBe('2');
    const synced = bookSent(client).filter((m) => m?.t === 'sync');
    expect(synced).toContainEqual(expect.objectContaining({ b: BOOK_ID, v: VERSION, p: 2 }));
  });

  it('an ended room forgets the saved book', async () => {
    const storage = memoryStorage();
    const { client } = await teacherOnPage2(storage);
    expect(storage.items.has(SAVED)).toBe(true);
    act(() => client.push({ status: 'closed' }));
    expect(storage.items.has(SAVED)).toBe(false);
  });

  it('the switch turned off closes the shared book for everyone', async () => {
    const storage = memoryStorage();
    (await teacherOnPage2(storage)).view.unmount();
    const { client } = openBookRoom({ role: 'teacher', books: { storage, enabled: false } });
    await waitFor(() => expect(bookSent(client)).toContainEqual({ t: 'close' }));
    expect(screen.queryByTestId('book-stage')).toBeNull();
  });

  it('a switch still on its default while the settings load never closes the book', async () => {
    const storage = memoryStorage();
    (await teacherOnPage2(storage)).view.unmount();
    const books = { storage, enabled: false, known: false };
    const { client } = openBookRoom({ role: 'teacher', books });
    expect((await screen.findByTestId('book-stage')).dataset.page).toBe('2');
    expect(bookSent(client)).not.toContainEqual({ t: 'close' });
  });
});
