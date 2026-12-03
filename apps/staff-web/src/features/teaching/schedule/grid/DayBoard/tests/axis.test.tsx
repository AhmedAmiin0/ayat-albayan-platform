import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { DayBoard } from '@/features/teaching/schedule/grid/DayBoard/DayBoard';
import { boardRows } from '@/features/teaching/schedule/overview';
import { T_ABRAR } from '@/features/teaching/schedule/overview-fixture';
import { configWrapper } from '@ab/web-kit/testing';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));

const NOW = new Date('2026-10-03T09:00:00.000Z');

const axisText = () =>
  [...document.querySelectorAll('[data-axis-hour]')].map((tick) => tick.textContent);

describe('DayBoard hour axis (UX-R2-72)', () => {
  it('prints the ticks on the 12-hour clock the lesson chips use', () => {
    const rows = boardRows([T_ABRAR], [], 'Asia/Riyadh');
    render(<DayBoard day="2026-10-04" rows={rows} now={NOW} onOpen={vi.fn()} />, {
      wrapper: configWrapper(),
    });
    expect(axisText()).toEqual(['8 ص', '12 م', '4 م', '8 م', '12 ص']);
  });

  it('keeps the axis when no teacher has a row', () => {
    render(<DayBoard day="2026-10-04" rows={[]} now={NOW} onOpen={vi.fn()} />, {
      wrapper: configWrapper(),
    });
    expect(axisText()).toHaveLength(5);
    expect(axisText().some((tick) => tick?.startsWith('0'))).toBe(false);
  });
});
