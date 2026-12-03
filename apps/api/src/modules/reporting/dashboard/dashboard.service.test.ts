import { describe, expect, it, vi } from 'vitest';
import { readerOf } from '@/common/settings/settings.fakes';
import type { DashboardRepo } from './dashboard.repo';
import { DashboardService } from './dashboard.service';
import { DashboardSettings } from './dashboard.settings';
import type { FinanceService } from './finance/finance.service';
import type { WorkRepo } from './work/work.repo';

const NOW = new Date('2026-10-02T09:00:00.000Z');
const SUHAILA = { id: 's1', code: 'AB-0183', name: 'سهيلة' };
const LEADS = [
  { id: 'l1', status: 'converted', source: 'facebook_ad' },
  { id: 'l2', status: 'new', source: 'facebook_ad' },
];

const FINANCE = {
  currency: 'SAR',
  revenue: 145,
  teacher_cost: 0,
  teacher_paid: 0,
  expenses: 0,
  gross_margin: 145,
  by_source: [],
  fx_date: null,
  fx_missing: [],
  by_month: [],
  expenses_by_category: {},
  fx_rates: { SAR: 1 },
  unrated_lessons: 0,
};

function service(required = true) {
  const counts = {
    leads: vi.fn().mockResolvedValue(LEADS),
    lessons: vi.fn().mockResolvedValue([{ id: 'x', status: 'completed', teacher_id: 't1' }]),
    activeStudents: vi.fn().mockResolvedValue(9),
    unpaidSubscriptions: vi.fn().mockResolvedValue(2),
    openTasks: vi.fn().mockResolvedValue(1),
    teachers: vi.fn().mockResolvedValue([{ id: 't1', display_name_ar: 'أبرار', max_students: 10 }]),
    loadStudents: vi.fn().mockResolvedValue([{ id: 's1', teacher_id: 't1' }]),
  };
  const pending = [
    {
      lesson_id: 'L',
      student: SUHAILA,
      lesson: {
        starts_at: '2026-10-01T16:00:00Z',
        status: 'completed',
        teacher: { id: 't1', display_name_ar: 'أبرار' },
      },
    },
  ];
  const work = {
    pendingReports: vi.fn().mockResolvedValue(pending),
    unpaid: vi.fn().mockResolvedValue([]),
    openTasks: vi.fn().mockResolvedValue([
      {
        id: 'k',
        kind: 'renewal_due',
        subject_type: 'subscription',
        subject_id: 'sub1',
        title: null,
        due_at: null,
        done_at: null,
        created_at: 'x',
      },
      {
        id: 'k2',
        kind: 'renewal_due',
        subject_type: 'subscription',
        subject_id: 'sub1',
        title: null,
        due_at: null,
        done_at: null,
        created_at: 'y',
      },
    ]),
    taskSubjects: vi
      .fn()
      .mockResolvedValue([
        { id: 'sub1', student: SUHAILA, balance: { lessons_total: 4, lessons_used: 2 } },
      ]),
  };
  const money = { finance: vi.fn().mockResolvedValue(FINANCE) };
  const svc = new DashboardService(
    counts as unknown as DashboardRepo,
    work as unknown as WorkRepo,
    money as unknown as FinanceService,
    readerOf(DashboardSettings, {
      reporting_currency: 'SAR',
      lesson_confirmation_required: required,
    }),
  );
  return { svc, counts, work, money };
}

describe('DashboardService.summary (R-RPT-01)', () => {
  it('every count comes from a status; finance gets the range and its leads', async () => {
    const { svc, counts, money } = service();
    const range = { from: '2026-09-01', to: '2026-10-02' };
    const s = await svc.summary(range, NOW);
    expect(s.funnel).toMatchObject({ new: 1, converted: 1, lost: 0 });
    expect(s).toMatchObject({
      active_students: 9,
      needs_confirmation: 0,
      pending_reports: 1,
      unpaid_subscriptions: 2,
      open_tasks: 1,
    });
    expect(s.lessons_by_status).toMatchObject({ completed: 1, scheduled: 0 });
    expect(s.teacher_load).toEqual([
      { teacher_id: 't1', display_name_ar: 'أبرار', lessons: 1, students: 1, max_students: 10 },
    ]);
    expect(s.finance).toEqual(FINANCE);
    expect(money.finance).toHaveBeenCalledWith({ range, leads: LEADS });
    expect(counts.leads.mock.calls[0]?.[0].from.toISOString()).toBe('2026-08-31T21:00:00.000Z');
  });

  it('a summary whose finance misses its months is 500 response_invalid', async () => {
    const { svc, money } = service();
    money.finance.mockResolvedValue({ ...FINANCE, by_month: undefined });
    const range = { from: '2026-10-01', to: '2026-10-02' };
    await expect(svc.summary(range, NOW)).rejects.toMatchObject({ message: 'response_invalid' });
  });
});

describe('DashboardService.queue', () => {
  it('reads balances once per package and returns the three lists', async () => {
    const { svc, work } = service();
    const q = await svc.queue(NOW);
    expect(work.taskSubjects).toHaveBeenCalledWith(['sub1']);
    expect(q.pending_reports.total).toBe(1);
    expect(q.tasks.items[0]).toMatchObject({ student: SUHAILA, balance: { used: 2, total: 4 } });
    expect(q.unpaid).toEqual({ total: 0, items: [] });
  });

  it('«يحتاج تأكيد» counts the window\'s scheduled lessons, the set the schedule link opens', async () => {
    const { svc, counts } = service();
    const of = (id: string, status: string) => ({ id, status, teacher_id: 't1' });
    counts.lessons.mockResolvedValue([of('a', 'scheduled'), of('b', 'scheduled'), of('c', 'confirmed'), of('d', 'rescheduled')]);
    const s = await svc.summary({ from: '2026-10-03', to: '2026-10-09' }, NOW);
    expect([s.needs_confirmation, s.lessons_by_status.scheduled]).toEqual([2, 2]);
  });

  it('«يحتاج تأكيد» is 0 while no confirmation is required', async () => {
    const { svc, counts } = service(false);
    counts.lessons.mockResolvedValue([{ id: 'a', status: 'scheduled', teacher_id: 't1' }]);
    const s = await svc.summary({ from: '2026-09-01', to: '2026-10-02' }, NOW);
    expect([s.needs_confirmation, s.lessons_by_status.scheduled]).toEqual([0, 1]);
  });
});
