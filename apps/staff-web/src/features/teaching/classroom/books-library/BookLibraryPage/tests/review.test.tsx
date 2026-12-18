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
const BOOK = aLibraryBook({ title: 'نور البيان' }).ready(3).build();

describe('«مكتبة الحلقات»: recovery, structure and counts', () => {
  afterEach(() => libraryApi.reset());

  it('a list that could not be read offers a retry that reads it again', async () => {
    libraryApi.onRead(() => Promise.reject(new Error('down')));
    showLibrary();
    const retry = await screen.findByRole('button', { name: t.common.retry });
    libraryApi.reset('read');
    libraryApi.answer('GET', '/books', { books: [BOOK] });
    fireEvent.click(retry);
    expect(await screen.findByRole('heading', { level: 2, name: 'نور البيان' })).toBeTruthy();
  });

  it("names each row's actions after its book", async () => {
    showLibrary([BOOK]);
    const group = await screen.findByRole('group', {
      name: t.common.rowActions.replace('{name}', 'نور البيان'),
    });
    expect(within(group).getByRole('button', { name: w.actions.assign })).toBeTruthy();
  });

  it('counts pages with the Arabic number forms', async () => {
    showLibrary([BOOK]);
    expect(await screen.findByText(counted(w.pages, 3))).toBeTruthy();
    expect(counted(w.pages, 3)).not.toBe(counted(w.pages, 11));
  });

  it('the teachers list that could not be read offers a retry in the dialog', async () => {
    showLibrary([BOOK]);
    libraryApi.reset('read');
    libraryApi.onRead(() => Promise.reject(new Error('down')));
    fireEvent.click(await screen.findByRole('button', { name: w.actions.assign }));
    const dialog = within(await screen.findByRole('dialog'));
    fireEvent.click(dialog.getByRole('radio', { name: w.assignDialog.chosen }));
    expect(await dialog.findByRole('button', { name: t.common.retry })).toBeTruthy();
  });
});
