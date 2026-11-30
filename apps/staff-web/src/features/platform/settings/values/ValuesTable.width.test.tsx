import { screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import {
  findRow,
  renderValues,
} from '@/features/platform/settings/values/testing/values-test-utils';
import { byPath, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: [], can: () => true }),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const v = t.settingsValues;
const FOLD = 'hidden';
const SHOW = '@2xl/values:table-cell';

afterEach(() => apiFetch.mockReset());

async function openTable() {
  renderValues(apiFetch);
  await findRow(t.settings.bookingHorizonWeeks);
  const table = screen.getByRole('table');
  await waitFor(() => expect(table.getAttribute('aria-busy')).toBeNull());
  return table;
}

describe('«القيم» table fits its box without a sideways scroll (docs/66 §5)', () => {
  it('no fixed minimum width; the box is a named container', async () => {
    const table = await openTable();
    expect(table.className).not.toMatch(/min-w-/);
    expect(table.parentElement?.className).toContain('@container/values');
  });

  it('the default and last-change columns fold away in a narrow box', async () => {
    const table = await openTable();
    const heads = [...table.querySelectorAll('thead th')];
    const folded = heads.filter((th) => th.classList.contains(FOLD)).map((th) => th.textContent);
    expect(folded).toEqual([v.cols.default, v.cols.last]);
    heads
      .filter((th) => th.classList.contains(FOLD))
      .forEach((th) => expect(th.classList.contains(SHOW)).toBe(true));
  });

  it('every row folds the same two cells, so the columns stay aligned', async () => {
    const table = await openTable();
    const rows = [...table.querySelectorAll('tbody tr')];
    expect(rows.length).toBeGreaterThan(0);
    rows.forEach((tr) => {
      const cells = [...tr.children];
      const folded = cells.flatMap((c, i) => (c.classList.contains(FOLD) ? [i] : []));
      expect(folded).toEqual([2, 3]);
    });
  });

  it('the name, value and action columns always show', async () => {
    const table = await openTable();
    const heads = [...table.querySelectorAll('thead th')];
    const shown = heads.filter((th) => !th.classList.contains(FOLD)).map((th) => th.textContent);
    expect(shown).toEqual([v.cols.name, v.cols.value, v.cols.action]);
  });
});
