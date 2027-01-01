import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import {
  answerList,
  asked,
  renderGirlsPage,
} from '@/features/people/students/list/girls/testing/girls-page';
import { GIRL } from '@/features/people/students/list/girls/testing/girls.data';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const W = t.genderRule;
const line = (n: number) => W.withMan.replace('{n}', String(n));
const showThem = () => screen.queryByRole('button', { name: W.showThem });

describe('the line over the students’ list (R-OPEN-02)', () => {
  beforeEach(() => mockApi.reset());

  it('says how many; «اعرضهن» shows all of them, whatever was filtered before', async () => {
    answerList(mockApi, (query) => ({
      items: [GIRL],
      girls: 3,
      total: query.has('woman') ? 3 : 1,
    }));
    const { onChange } = renderGirlsPage({
      search: 'سهيلة',
      page: 2,
      filters: { status: 'active', teacher: 'none' },
    });
    expect(await screen.findByText(line(3))).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: W.showThem }));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ search: '', page: 1, filters: { woman: 'needed' } }),
    );
    await screen.findByText(t.students.count.replace('{n}', '3'));
    expect(asked(mockApi, '/students?').at(-1)).toBe('/students?page=1&pageSize=20&woman=needed');
    expect(screen.queryByText(line(3))).toBeNull();
    expect(showThem()).toBeNull();
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: t.common.search }).value).toBe('');
    const all = screen.getByRole('button', { name: t.studentLists.all });
    expect(all.getAttribute('aria-pressed')).toBe('true');
  });

  it('the focus stays over the list when the pressed button goes away', async () => {
    answerList(mockApi, () => ({ items: [GIRL], girls: 1 }));
    renderGirlsPage();
    const button = await screen.findByRole('button', { name: W.showThem });
    button.focus();
    fireEvent.click(button);
    await waitFor(() => expect(showThem()).toBeNull());
    expect(document.activeElement).toBe(screen.getByRole('group', { name: W.filter }));
  });

  it.each([0, null, undefined])('no line while the number is %s', async (girls) => {
    answerList(mockApi, () => ({ items: [GIRL], girls }));
    renderGirlsPage();
    await screen.findByText('سهيلة');
    expect(showThem()).toBeNull();
    expect(screen.queryByText(line(0))).toBeNull();
    expect(screen.queryByRole('group', { name: W.filter })).toBeNull();
  });

  it('the rule went off under a kept filter: whole list, one line, and the chip to go', async () => {
    const boy = { ...GIRL, id: 's3', name: 'يوسف', man_name: null };
    answerList(mockApi, () => ({ items: [{ ...GIRL, man_name: null }, boy], girls: null }));
    renderGirlsPage({ filters: { woman: 'needed' } });
    expect(await screen.findByText(W.filterGone)).toBeTruthy();
    expect(screen.getByText('سهيلة')).toBeTruthy();
    expect(screen.getByText('يوسف')).toBeTruthy();
    expect(showThem()).toBeNull();
    const filter = `${W.filterGroup}: ${W.filter}`;
    fireEvent.click(
      screen.getByRole('button', { name: t.table.removeFilter.replace('{filter}', filter) }),
    );
    await waitFor(() => expect(screen.queryByText(W.filterGone)).toBeNull());
  });
});
