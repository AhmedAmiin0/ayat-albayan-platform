import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CalendarWeek } from '@ab/web-kit/schedule/calendar/CalendarWeek';
import {
  aLesson,
  fixtureEntry,
  fixtureWeek,
  type FixtureLesson,
} from '@ab/web-kit/schedule/calendar/testing/calendar.fixture';

const SUNDAY = '2026-10-04';

function draw(lessons: FixtureLesson[]) {
  render(
    <CalendarWeek
      view={fixtureWeek(lessons, '2026-10-04T15:30:00.000Z')}
      entry={fixtureEntry}
      onLesson={vi.fn()}
      onDay={vi.fn()}
    />,
  );
  return (name: string) => screen.getByRole('button', { name: new RegExp(name) });
}

/** The block's own lines: its direct children, each truncated with an ellipsis. */
const lines = (block: HTMLElement) => [...block.children] as HTMLElement[];

describe('CalendarWeek blocks side by side', () => {
  it('stacks time, students and teacher on their own truncated lines', () => {
    const ids = ['A', 'B', 'C'];
    const block = draw(ids.map((id) => aLesson({ id, date: SUNDAY, hour: 17 })))('Student A');
    const [time, student, teacher, status] = lines(block);
    expect(time?.textContent).toBe('5:00 م');
    expect(time?.querySelector('svg')).toBeTruthy();
    expect([student?.textContent, teacher?.textContent, status?.textContent]).toEqual([
      'Student A',
      'Teacher B',
      'مؤكدة',
    ]);
    for (const line of lines(block)) expect(line.className).toContain('truncate');
    expect(block.getAttribute('aria-label')).toContain('Student A مع Teacher B');
  });

  it('keeps the time and students on one line when a block has its column alone', () => {
    const block = draw([aLesson({ id: 'A', date: SUNDAY, hour: 17 })])('Student A');
    expect(lines(block)[0]?.textContent).toContain('Student A');
    expect(lines(block)).toHaveLength(3);
  });
});
