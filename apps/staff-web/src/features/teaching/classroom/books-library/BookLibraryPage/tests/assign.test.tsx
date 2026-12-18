import { fireEvent, screen, within } from '@testing-library/react';
import { aLibraryBook } from '@ab/shared/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { libraryApi, showLibrary } from './library.fixture';
import { TEACHERS } from './library-teachers';

vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => libraryApi.call(request),
}));

const w = t.bookLibrary;
const a = w.assignDialog;
const BOOK = aLibraryBook({ title: 'نور البيان' }).ready().build();
const [SARA] = TEACHERS;

async function openAssign() {
  libraryApi.onWrite(async () => BOOK);
  showLibrary([BOOK]);
  fireEvent.click(await screen.findByRole('button', { name: w.actions.assign }));
  return within(
    await screen.findByRole('dialog', { name: a.title.replace('{title}', 'نور البيان') }),
  );
}

describe('«المعلمون»: who opens a book', () => {
  afterEach(() => libraryApi.reset());

  it('«معلمون محددون» needs a teacher before anything is sent', async () => {
    const dialog = await openAssign();
    fireEvent.click(dialog.getByRole('radio', { name: a.chosen }));
    fireEvent.click(dialog.getByRole('button', { name: t.common.save }));
    expect(await dialog.findByText(a.needTeacher)).toBeTruthy();
    expect(libraryApi.writes()).toEqual([]);
  });

  it('saves the chosen teachers', async () => {
    const dialog = await openAssign();
    fireEvent.click(dialog.getByRole('radio', { name: a.chosen }));
    fireEvent.click(await dialog.findByRole('checkbox', { name: SARA?.display_name_ar }));
    fireEvent.click(dialog.getByRole('button', { name: t.common.save }));
    await vi.waitFor(() =>
      expect(libraryApi.writes()).toEqual([
        expect.objectContaining({
          method: 'PUT',
          path: `/books/${BOOK.id}/teachers`,
          body: { audience: 'chosen', teacher_ids: [SARA?.id] },
        }),
      ]),
    );
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it("a teacher's own book has no «المعلمون» button (only its owner opens it)", async () => {
    const own = aLibraryBook({ title: 'ورقة المعلمة' }).ready().ownedBy(SARA?.id ?? '').build();
    showLibrary([own]);
    expect(await screen.findByText('ورقة المعلمة')).toBeTruthy();
    expect(screen.queryByRole('button', { name: w.actions.assign })).toBeNull();
  });

  it('«كل المعلمين» clears the list', async () => {
    const dialog = await openAssign();
    fireEvent.click(dialog.getByRole('radio', { name: a.all }));
    fireEvent.click(dialog.getByRole('button', { name: t.common.save }));
    await vi.waitFor(() =>
      expect(libraryApi.writes()).toEqual([
        expect.objectContaining({ body: { audience: 'all_teachers', teacher_ids: [] } }),
      ]),
    );
  });
});
