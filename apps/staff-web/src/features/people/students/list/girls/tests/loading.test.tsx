import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { renderGirlsPage } from '@/features/people/students/list/girls/testing/girls-page';
import { GIRL, JOUD } from '@/features/people/students/list/girls/testing/girls.data';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: [], can: () => true }),
}));

const W = t.genderRule;
const act = (name: string) => ({ name: W.chooseWomanFor.replace('{name}', name) });
const rowOf = async (name: string) => {
  const row = (await screen.findByRole('button', { name })).closest('tr');
  if (!row) throw new Error(`no row of ${name}`);
  return within(row);
};

describe('the list of before, while the girls are read (R-OPEN-02)', () => {
  beforeEach(() => mockApi.reset());

  it('its rows keep their own cells', async () => {
    const boy = { ...JOUD, id: 's3', name: 'يوسف', man_name: null };
    mockApi.onRead(({ path }) => {
      if (path.includes('woman=needed')) return new Promise(() => undefined);
      const page = { items: [GIRL, boy], total: 2, page: 1, pageSize: 20, girls_with_man: 1 };
      return path.startsWith('/students?') ? page : [];
    });
    renderGirlsPage();
    fireEvent.click(await screen.findByRole('button', { name: W.showThem }));
    expect((await rowOf('يوسف')).queryByRole('button', act('يوسف'))).toBeNull();
    expect((await rowOf('يوسف')).getByText('أ. عمر')).toBeTruthy();
    expect((await rowOf('سهيلة')).getByRole('button', act('سهيلة'))).toBeTruthy();
  });

  it('empty, it says it is loading, not that nobody waits', async () => {
    mockApi.onRead(({ path }) => {
      if (path.includes('woman=needed')) return new Promise(() => undefined);
      const page = { items: [], total: 0, page: 1, pageSize: 20, girls_with_man: 2 };
      return path.startsWith('/students?') ? page : [];
    });
    renderGirlsPage({ search: 'x' });
    fireEvent.click(await screen.findByRole('button', { name: W.showThem }));
    expect(await screen.findByText(t.common.loading)).toBeTruthy();
    expect(screen.queryByText(W.noneWaiting)).toBeNull();
  });
});
