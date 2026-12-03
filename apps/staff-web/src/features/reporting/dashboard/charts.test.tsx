import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { SUMMARY } from './dashboard-fixture';
import { ExpensesByCategory } from './finance/ExpensesByCategory';
import { FinanceByMonth } from './finance/FinanceByMonth';
import { FunnelChart } from './funnel/FunnelChart';
import { LessonsByStatus } from './today/LessonsByStatus';
import { SourceTable } from './funnel/SourceTable';
import { loadLabel, TeacherLoad } from './today/TeacherLoad';
import { configWrapper } from '@ab/web-kit/testing';

vi.mock('@tanstack/react-router', async () => ({ Link: (await import('./link-mock')).Link }));

const shares = (el: HTMLElement) => [...el.querySelectorAll('[data-share]')].map((b) => b.getAttribute('data-share'));

describe('dashboard charts (one bar system, each a labelled table)', () => {
  it('funnel: four stages, all leads first, conversion from the stage before', () => {
    render(<FunnelChart funnel={SUMMARY.funnel} />);
    const table = screen.getByRole('table', { name: t.dashboard.funnel });
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows.map((r) => within(r).getByRole('rowheader').textContent)).toEqual([
      t.dashboard.leadsInRange,
      t.enums.leadStatus.trial_booked,
      t.enums.leadStatus.trial_done,
      t.enums.leadStatus.converted,
    ]);
    expect(rows[1]?.textContent).toContain('30%');
    expect(shares(table)[0]).toBe('1.000');
  });

  it('lessons by status: one share bar, only statuses with lessons, each with its word', () => {
    const wrapper = configWrapper(true);
    const { container } = render(<LessonsByStatus counts={SUMMARY.lessons_by_status} />, {
      wrapper,
    });
    const bar = screen.getByRole('group', { name: t.dashboard.lessonsByStatus });
    const items = within(bar).getAllByRole('listitem');
    expect(items.map((i) => i.getAttribute('data-segment'))).toEqual([
      'scheduled',
      'completed',
      'no_show',
    ]);
    expect(items[0]?.textContent).toContain(t.enums.lessonStatus.scheduled);
    expect(items[1]?.textContent).toContain('2');
    expect(items[1]?.textContent).toContain('50%');
    expect(container.querySelector('table')).toBeNull();
  });

  it('lessons by status: only a status that needs someone leaves the neutral inks', () => {
    const flagged = () =>
      [...document.querySelectorAll('[data-fill]')]
        .filter((f) => /bg-(act|danger)/.test(f.className))
        .map((f) => f.getAttribute('data-fill'));
    const { unmount } = render(<LessonsByStatus counts={SUMMARY.lessons_by_status} />, {
      wrapper: configWrapper(),
    });
    expect(flagged()).toEqual(['no_show']);
    unmount();
    const required = configWrapper(true);
    render(<LessonsByStatus counts={SUMMARY.lessons_by_status} />, { wrapper: required });
    expect(flagged()).toEqual(['scheduled', 'no_show']);
  });

  it('no lessons: one plain line', () => {
    const counts = { ...SUMMARY.lessons_by_status, scheduled: 0, completed: 0, no_show: 0 };
    render(<LessonsByStatus counts={counts} />, { wrapper: configWrapper() });
    expect(screen.getByText(t.dashboard.noLessons)).toBeTruthy();
  });

  it('teacher load: students against the maximum, a meter toward max', () => {
    expect(loadLabel({ students: 4, max_students: 12 })).toBe('4 من 12');
    expect(loadLabel({ students: 4, max_students: null })).toBe('4');
    render(<TeacherLoad rows={SUMMARY.teacher_load} />);
    const table = screen.getByRole('table', { name: t.dashboard.teacherLoad });
    expect(shares(table)).toEqual(['0.333']);
    expect(within(table).getByRole('link', { name: 'فاطمة الزهراء' }).getAttribute('href')).toBe('/admin/teachers/t1');
  });

  it('money by month: the three measures share one scale; the margin is a signed number', () => {
    render(<FinanceByMonth months={SUMMARY.finance.by_month} currency="SAR" />);
    const table = screen.getByRole('table', { name: `${t.dashboard.byMonth} (SAR)` });
    expect(shares(table)).toEqual(['0.101', '0.000', '1.000', '0.031', '0.009', '0.026']);
    expect(table.textContent).toContain('-1,294');
  });

  it('by source: a guardian without a source reads «غير معروف»; ad spend note under it', () => {
    render(<SourceTable rows={SUMMARY.finance.by_source} />);
    expect(screen.getByRole('rowheader', { name: t.dashboard.unknownSource })).toBeTruthy();
    expect(screen.getByText(t.dashboard.adSpendNote)).toBeTruthy();
  });

  it('expenses by category: only categories with spend; none → one line', () => {
    const { unmount } = render(
      <ExpensesByCategory byCategory={SUMMARY.finance.expenses_by_category} />,
    );
    expect(screen.getAllByRole('rowheader').map((h) => h.textContent)).toEqual([
      t.enums.expenseCategory.ads,
      t.enums.expenseCategory.content,
      t.enums.expenseCategory.tools,
    ]);
    unmount();
    render(
      <ExpensesByCategory byCategory={{ ads: 0, content: 0, tools: 0, operations: 0, other: 0 }} />,
    );
    expect(screen.getByText(t.dashboard.noExpenses)).toBeTruthy();
  });
});
