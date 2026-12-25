import type { StaffRow } from '@ab/shared';
import { aContract, aStaffMember } from '@ab/shared/testing';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import { hrRequests } from '@/features/people/staff/testing/hr-harness';
import { openList, type ListScene } from '@/features/people/staff/testing/list-host';
import { HUDA, NOURA, TEACHING } from '@/features/people/staff/testing/people';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/people/staff/testing/fake-link')).FakeLink,
}));
afterEach(() => mockApi.reset());

const L = t.hr.list;
const residence = { name_ar: 'إقامة', name_en: 'Residence permit' };
const whole = aStaffMember()
  .in({ id: TEACHING.id, name: TEACHING.name })
  .under({ id: NOURA.id, name: NOURA.name, avatar_url: null })
  .contracts(aContract().paidBy('lesson').build())
  .awayToday(false);
const rowOf = async (name: string) => {
  const row = (await screen.findByRole('link', { name })).closest('tr');
  if (!row) throw new Error(`no row of ${name}`);
  return within(row);
};
const heads = () => screen.getAllByRole('columnheader').map((head) => head.textContent);

describe('the staff list (docs/81 §3, board Staff)', () => {
  it('a row says who it is, where, under whom, how they are paid and the state of the papers', async () => {
    const opened = openList(mockApi, { pages: [whole.papers({ state: 'complete' }).row()] });
    const row = await rowOf(HUDA.name);
    for (const text of ['معلم/ة', TEACHING.name, NOURA.name, t.hr.staff.paidBy.lesson])
      expect(row.getByText(text)).toBeTruthy();
    expect(row.getByText(t.hr.papers.chip.complete)).toBeTruthy();
    expect(row.getByRole('link').getAttribute('href')).toBe(`/admin/staff/${HUDA.id}`);
    fireEvent.click(row.getByText(TEACHING.name));
    expect(opened).toEqual([HUDA.id]);
  });

  it('somebody without a department, a leader or a contract is said in words', async () => {
    openList(mockApi, { pages: [aStaffMember().row()] });
    const row = await rowOf(HUDA.name);
    for (const text of [L.noDepartment, L.noManager, L.noContract])
      expect(row.getByText(text)).toBeTruthy();
  });

  it.each([
    [{ state: 'missing', count: 1 }, 'تنقص ورقة واحدة'],
    [{ state: 'missing', count: 2 }, 'تنقص ورقتان'],
    [{ state: 'ended', kind: residence }, 'إقامة: انتهت المدة'],
    [{ state: 'ending', kind: residence, days_left: 0 }, 'إقامة: اليوم آخر يوم'],
    [{ state: 'ending', kind: residence, days_left: 12 }, 'إقامة: يتبقى 12 يومًا'],
    [{ state: 'past_keep', count: 1 }, 'انتهت مدة حفظ ورقة واحدة'],
    [{ state: 'past_keep', count: 2 }, 'انتهت مدة حفظ ورقتين'],
    [{ state: 'past_keep', count: 3 }, 'انتهت مدة حفظ 3 أوراق'],
    [{ state: 'past_keep', count: 11 }, 'انتهت مدة حفظ 11 ورقة'],
  ] as const)('the papers %o read «%s»', async (chip, words) => {
    openList(mockApi, { pages: [whole.papers(chip).row()] });
    expect((await rowOf(HUDA.name)).getByText(words)).toBeTruthy();
  });

  it('who is away today and who has a last day is marked', async () => {
    const left = aStaffMember().named(NOURA.id, NOURA.name).left('2027-01-04').row();
    openList(mockApi, { pages: [whole.awayToday(true).row(), left] });
    expect((await rowOf(HUDA.name)).getByText(t.hr.staff.listStates.away)).toBeTruthy();
    expect((await rowOf(NOURA.name)).getByText('آخر يوم: 4 يناير 2027')).toBeTruthy();
  });

  it('what the server left out has no column and no chip', async () => {
    const bare: StaffRow = aStaffMember().papersOnly().row();
    openList(mockApi, {
      keys: ['staff.papers'],
      pages: () => ({
        items: [{ ...bare, papers: { state: 'complete' } }],
        next_cursor: null,
        counts: { working: 1, papers_ending: 0 },
        server_now: '2027-01-05T09:00:00Z',
      }),
    });
    await rowOf(HUDA.name);
    expect(heads()).toEqual([
      L.columns.person,
      L.columns.department,
      L.columns.manager,
      L.columns.papers,
    ]);
    expect(screen.getByRole('button', { name: new RegExp(L.quick.papers) })).toBeTruthy();
    expect(screen.queryByRole('button', { name: new RegExp(L.quick.away) })).toBeNull();
    expect(screen.queryByRole('button', { name: L.add })).toBeNull();
    expect(hrRequests(mockApi).map(({ path }) => path)).toEqual(['/hr/staff']);
  });

  it('staff.read alone gets no papers: the last column is the state', async () => {
    openList(mockApi, { keys: ['staff.read'], pages: [whole.row()] });
    await rowOf(HUDA.name);
    expect(heads().at(-1)).toBe(L.columns.state);
  });

  it.each([
    ['staff.write without the settings has its own way to them', true, []],
    ['with the settings they are a tab there', false, ['settings.read']],
  ] as const)('the departments: %s', async (_when, isShown, more) => {
    openList(mockApi, { keys: ['staff.read', 'staff.write', ...more], pages: [whole.row()] });
    await rowOf(HUDA.name);
    const link = screen.queryByRole('link', { name: t.hr.departments.caption });
    expect(link?.getAttribute('href') ?? null).toBe(isShown ? '/admin/staff/departments' : null);
  });

  it('nobody yet: it says what to do', async () => {
    openList(mockApi);
    expect(await screen.findByText(L.empty)).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.getByRole('button', { name: L.add })).toBeTruthy();
  });

  it('a failed read says so and can be asked again', async () => {
    openList(mockApi, {
      pages: () => {
        throw new ApiError(500, {});
      },
    });
    expect(await screen.findByText(L.loadError)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.common.retry })).toBeTruthy();
  });

  const shut: [string, ListScene][] = [
    ['the part is off', { on: false }],
    ['neither right is held', { keys: ['settings.read', 'staff.leave'] }],
  ];
  it.each(shut)('%s: the page is not found and nothing is asked', async (_, scene) => {
    openList(mockApi, scene);
    expect(await screen.findByText(t.common.notFound)).toBeTruthy();
    expect(hrRequests(mockApi)).toEqual([]);
  });
});
