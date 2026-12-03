import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { TrialHistoryTable } from '@/features/teaching/booking/trial-date/history/TrialHistoryTable/TrialHistoryTable';
import { history, row } from '@/features/teaching/booking/trial-date/trial-fixture';

const OUTCOMES = ['upcoming', 'moved', 'absent', 'attended', 'cancelled', 'awaiting'] as const;
const six = OUTCOMES.map((outcome, i) => row({ lesson_id: `l${i}`, outcome }));
const table = () => screen.getByTestId('trial-date-history');
const textOf = (el: HTMLElement | undefined) => el?.textContent;
const toneOf = (el: HTMLElement | undefined) =>
  el?.querySelector('[data-tone]')?.getAttribute('data-tone');

describe('TrialHistoryTable (R-STU-05, R-SCH-07)', () => {
  it('lists each date with its teacher, outcome chip and who picked it', () => {
    render(<TrialHistoryTable history={history({ items: six.slice(0, 3) })} />);
    const rows = within(table()).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(3);
    expect(textOf(rows[0])).toContain('5:00 م');
    expect(textOf(rows[0])).toContain('أبرار');
    expect(textOf(rows[0])).toContain(t.trialDate.outcome.upcoming);
    expect(textOf(rows[1])).toContain(t.trialDate.outcome.moved);
    expect(textOf(rows[2])).toContain(t.trialDate.outcome.absent);
    expect(textOf(rows[0])).toContain('سارة');
    expect(toneOf(rows[2])).toBe('bad');
  });

  it('adds the family’s time under each date when their zone differs', () => {
    render(<TrialHistoryTable history={history({ family_tz: 'Europe/London' })} />);
    expect(within(table()).getByText(t.trialDate.familyTime.replace('{time}', 'الاثنين 5 أكتوبر 3:00 م'))).toBeTruthy();
  });

  it('no family line in the viewer’s own zone', () => {
    render(<TrialHistoryTable history={history()} />);
    expect(screen.queryByText(new RegExp(t.trialDate.familyTime.replace('{time}', '')))).toBeNull();
  });

  it('shows 5 rows, then all behind «عرض كل المواعيد»', () => {
    render(<TrialHistoryTable history={history({ items: six })} />);
    expect(within(table()).getAllByRole('row')).toHaveLength(6);
    fireEvent.click(screen.getByRole('button', { name: t.trialDate.web.showAll.replace('{n}', '6') }));
    expect(within(table()).getAllByRole('row')).toHaveLength(7);
    expect(screen.getByRole('button', { name: t.trialDate.web.showFewer })).toBeTruthy();
  });
});
