import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { openForm, pickLayan, type } from './place-form-harness';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const words = t.lessons.place;

afterEach(() => mockApi.reset('write'));

describe('the search of the form', () => {
  it('emptied, its old rows go; no match says so', async () => {
    openForm(mockApi, 'add');
    type('ليان');
    await screen.findByRole('button', { name: /ليان/ }, { timeout: 2000 });
    type('');
    await waitFor(() => expect(screen.queryByRole('button', { name: /ليان/ })).toBeNull());
    mockApi.onRead(() => ({ items: [], total: 0, page: 1, pageSize: 25 }));
    type('سلمى');
    expect(await screen.findByText(t.common.notFound, {}, { timeout: 2000 })).toBeTruthy();
  });

  it('focus moves to the chosen student, and back to the search', async () => {
    openForm(mockApi, 'add');
    await pickLayan();
    await waitFor(() => expect(document.activeElement?.getAttribute('aria-label')).toBe('ليان'));
    fireEvent.click(screen.getByRole('button', { name: words.pickOther }));
    await waitFor(() =>
      expect(document.activeElement?.getAttribute('aria-label')).toBe(words.pick),
    );
  });
});
