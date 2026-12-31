import { aBookPagesAnswer, BOOK_ID, MEETING_ROOM, VERSION } from '@ab/client-core/books/testing';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import {
  bookFrom,
  bookSent,
  openBookRoom,
} from '@ab/web-kit/classroom/room/books/testing/book-room.fixture';

const TEACHER = { identity: 'teacher-1', role: 'teacher' } as const;
const open = { t: 'open', b: BOOK_ID, v: VERSION, p: 3 } as const;

/** The drawn page at 640 × 905 CSS pixels, its top-left corner at (100, 50). */
async function drawnLayer(): Promise<Element> {
  const layer = await screen.findByTestId('book-page-layer');
  vi.spyOn(layer, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 50, 640, 905));
  return layer;
}

async function teacherWithBook() {
  const room = openBookRoom({ role: 'teacher' });
  fireEvent.click(screen.getByTestId('books-button'));
  fireEvent.click(await screen.findByRole('button', { name: /نور البيان/ }));
  return room;
}

describe('the shared book page', () => {
  it('draws the signed page image at its own proportions with its place in the book', async () => {
    await teacherWithBook();
    const image = await screen.findByTestId('book-page-image');
    expect(image.getAttribute('src')).toContain('/1.jpg');
    expect(image.getAttribute('alt')).toBe(t.bookRoom.page.replace('{page}', '١'));
    expect(screen.getByTestId('book-where').textContent).toBe('صفحة ١ من ١٢');
    expect(screen.getByTestId('book-chip').textContent).toContain('نور البيان');
  });

  it('a tap puts a ring of the picked kind where it landed, and sends it', async () => {
    const { client } = await teacherWithBook();
    fireEvent.click(screen.getByTestId('book-tool-tajweed'));
    fireEvent.pointerUp(await drawnLayer(), { clientX: 420, clientY: 502.5 });
    const ring = screen.getByTestId('book-ring');
    expect(ring.dataset.kind).toBe('tajweed');
    expect(ring.getAttribute('cx')).toBe('640');
    expect(ring.getAttribute('cy')).toBe('905');
    const mark = bookSent(client).find((m) => m?.t === 'mark');
    expect(mark).toMatchObject({ p: 1, x: 0.5, y: 0.5, k: 'tajweed' });
    expect(screen.getByTestId('book-marks').textContent).toContain(t.mushaf.kinds.tajweed);
  });

  it('the eraser removes the nearest ring; a note ring asks for its line', async () => {
    await teacherWithBook();
    fireEvent.click(screen.getByTestId('book-tool-note'));
    const layer = await drawnLayer();
    fireEvent.pointerUp(layer, { clientX: 420, clientY: 502.5 });
    fireEvent.change(screen.getByLabelText(t.bookRoom.note.label), { target: { value: 'مد' } });
    fireEvent.click(screen.getByRole('button', { name: t.bookRoom.note.save }));
    expect(screen.getByTestId('book-marks').textContent).toContain('مد');
    fireEvent.click(screen.getByTestId('book-tool-erase'));
    fireEvent.pointerUp(layer, { clientX: 430, clientY: 510 });
    expect(screen.queryByTestId('book-ring')).toBeNull();
  });

  it('the teacher turns the page for everyone', async () => {
    const { client } = await teacherWithBook();
    await screen.findByTestId('book-page-image');
    fireEvent.click(screen.getByTestId('book-next'));
    await waitFor(() => expect(screen.getByTestId('book-stage').dataset.page).toBe('2'));
    expect(bookSent(client)).toContainEqual({ t: 'goto', p: 2 });
  });

  it('in a meeting nobody is called the teacher: a guest follows the shown page', async () => {
    const { client } = openBookRoom({ role: 'guest', target: MEETING_ROOM });
    const fromAdmin = bookFrom(client, { identity: 'admin-1', role: 'admin' });
    act(() => fromAdmin(open));
    expect(await screen.findByText(t.bookRoom.followMeeting)).toBeTruthy();
    act(() => fromAdmin({ t: 'perm', student: true }));
    expect(screen.getByTestId('book-tool-point')).toBeTruthy();
    expect(screen.getByTestId('book-stage').textContent).not.toContain('المعلم');
  });

  it("a student follows the teacher's book and page and sees the teacher's rings", async () => {
    const { client } = openBookRoom({ role: 'guest' });
    const fromTeacher = bookFrom(client, TEACHER);
    act(() => fromTeacher(open));
    expect(await screen.findByTestId('book-stage')).toBeTruthy();
    expect(screen.getByText(t.bookRoom.follow)).toBeTruthy();
    expect(screen.queryByTestId('book-next')).toBeNull();
    act(() => fromTeacher({ t: 'mark', id: BOOK_ID, p: 3, x: 0.25, y: 0.75, k: 'mistake' }));
    expect((await screen.findByTestId('book-ring')).dataset.kind).toBe('mistake');
    act(() => fromTeacher({ t: 'goto', p: 4 }));
    expect(screen.getByTestId('book-stage').dataset.page).toBe('4');
    expect(screen.queryByTestId('book-ring')).toBeNull();
    expect(screen.queryByTestId('book-tool-mistake')).toBeNull();
  });

  it('a student marks only while allowed; a guardian only watches', async () => {
    const student = openBookRoom({ role: 'guest' });
    act(() => bookFrom(student.client, TEACHER)(open));
    await screen.findByTestId('book-stage');
    act(() => bookFrom(student.client, TEACHER)({ t: 'perm', student: true }));
    expect(screen.getByTestId('book-tool-point')).toBeTruthy();
    student.view.unmount();
    const guardian = openBookRoom({ role: 'guardian' });
    act(() => bookFrom(guardian.client, TEACHER)(open));
    await screen.findByTestId('book-stage');
    expect(screen.getByText(t.bookRoom.watch)).toBeTruthy();
    expect(screen.queryByTestId('book-tool-point')).toBeNull();
  });

  it('a swipe or a pinch on the page still scrolls and zooms it on a touch screen', async () => {
    await teacherWithBook();
    const layer = await screen.findByTestId('book-page-layer');
    expect(layer.getAttribute('class')).toContain('touch-manipulation');
    expect(layer.getAttribute('class')).not.toContain('touch-none');
  });

  it('a page that cannot be read says so and reads it again on retry', async () => {
    const { client, api } = openBookRoom({ role: 'guest' });
    api.onWrite(() => Promise.reject(new Error('down')));
    act(() => bookFrom(client, TEACHER)(open));
    expect(await screen.findByTestId('book-page-failed')).toBeTruthy();
    api.onWrite(() => aBookPagesAnswer({ page: 3, count: 12 }));
    fireEvent.click(screen.getByRole('button', { name: t.bookRoom.retry }));
    expect(await screen.findByTestId('book-page-image')).toBeTruthy();
  });
});
