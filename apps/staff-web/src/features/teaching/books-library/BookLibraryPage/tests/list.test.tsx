import { counted } from '@ab/core';
import { fireEvent, screen, within } from '@testing-library/react';
import { aLibraryBook } from '@ab/shared/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { libraryApi, showLibrary } from './library.fixture';

vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => libraryApi.call(request),
}));

const w = t.bookLibrary;
const READY = aLibraryBook({ id: 'b1000000-0000-4000-8000-000000000001', title: 'نور البيان' })
  .ready(40)
  .build();
const BROKEN = aLibraryBook({ id: 'b1000000-0000-4000-8000-000000000002', title: 'ورقة' })
  .failed('الملف محمي أو تالف')
  .chosen(['c1000000-0000-4000-8000-000000000001'])
  .build();
const NEW = aLibraryBook({ id: 'b1000000-0000-4000-8000-000000000003', title: 'جديد' })
  .ownedBy('c1000000-0000-4000-8000-000000000001')
  .disabled()
  .build();

const rowOf = async (title: string) => {
  const list = await screen.findByRole('list', { name: w.listLabel });
  const row = within(list).getByText(title).closest('li');
  if (!row) throw new Error(`no row for ${title}`);
  return within(row);
};

describe('«مكتبة الحلقات»: the list', () => {
  afterEach(() => libraryApi.reset());

  it('says when the library is empty and offers the upload', async () => {
    showLibrary([]);
    expect(await screen.findByText(w.empty)).toBeTruthy();
    expect(screen.getAllByRole('button', { name: w.upload }).length).toBeGreaterThan(0);
  });

  it('says when the list could not be read', async () => {
    libraryApi.onRead(() => Promise.reject(new Error('down')));
    showLibrary();
    expect(await screen.findByText(t.common.loadFailed)).toBeTruthy();
  });

  it('shows each book with its status, pages, audience and failure reason', async () => {
    showLibrary([READY, BROKEN, NEW]);
    const ready = await rowOf('نور البيان');
    expect(ready.getByText(w.status.ready)).toBeTruthy();
    expect(ready.getByText(counted(w.pages, 40))).toBeTruthy();
    expect(ready.getByText(w.audience.all_teachers)).toBeTruthy();
    const broken = await rowOf('ورقة');
    expect(broken.getByText(w.status.failed)).toBeTruthy();
    expect(broken.getByText('الملف محمي أو تالف')).toBeTruthy();
    expect(broken.getByText(w.audience.chosen)).toBeTruthy();
    const fresh = await rowOf('جديد');
    expect(fresh.getByText(w.status.processing)).toBeTruthy();
    expect(fresh.getByText(w.audience.owner)).toBeTruthy();
    expect(fresh.getByText(w.noPages)).toBeTruthy();
  });

  it('the switch turns a book off and on', async () => {
    libraryApi.onWrite(async () => READY);
    showLibrary([READY, NEW]);
    const label = (title: string) => w.switch.label.replace('{title}', title);
    const on = await screen.findByRole('switch', { name: label('نور البيان') });
    expect(on).toHaveProperty('checked', true);
    expect(screen.getByRole('switch', { name: label('جديد') })).toHaveProperty('checked', false);
    fireEvent.click(on);
    await vi.waitFor(() =>
      expect(libraryApi.writes()).toContainEqual(
        expect.objectContaining({
          method: 'PATCH',
          path: `/books/${READY.id}`,
          body: { enabled: false },
        }),
      ),
    );
  });

  it('offers «إعادة المحاولة» only on a failed book, and retries it', async () => {
    libraryApi.onWrite(async () => BROKEN);
    showLibrary([READY, BROKEN, NEW]);
    expect((await rowOf('نور البيان')).queryByRole('button', { name: w.actions.retry })).toBeNull();
    expect((await rowOf('جديد')).queryByRole('button', { name: w.actions.retry })).toBeNull();
    fireEvent.click((await rowOf('ورقة')).getByRole('button', { name: w.actions.retry }));
    await vi.waitFor(() =>
      expect(libraryApi.writes()).toEqual([
        expect.objectContaining({ method: 'POST', path: `/books/${BROKEN.id}/retry` }),
      ]),
    );
  });

  it('renames a book; an empty title is refused before any request', async () => {
    libraryApi.onWrite(async () => READY);
    showLibrary([READY]);
    fireEvent.click((await rowOf('نور البيان')).getByRole('button', { name: w.actions.rename }));
    const dialog = within(await screen.findByRole('dialog', { name: w.renameDialog.title }));
    const field = dialog.getByLabelText(w.renameDialog.label);
    fireEvent.change(field, { target: { value: '  ' } });
    fireEvent.click(dialog.getByRole('button', { name: t.common.save }));
    expect(await dialog.findByText(t.common.required)).toBeTruthy();
    expect(libraryApi.writes()).toEqual([]);
    fireEvent.change(field, { target: { value: 'نور البيان ١' } });
    fireEvent.click(dialog.getByRole('button', { name: t.common.save }));
    await vi.waitFor(() =>
      expect(libraryApi.writes()).toEqual([
        expect.objectContaining({ method: 'PATCH', body: { title: 'نور البيان ١' } }),
      ]),
    );
  });
});
