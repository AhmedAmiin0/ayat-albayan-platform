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
  it('gives the time its own line, then the glyph and students, the teacher, the status', () => {
    const ids = ['A', 'B'];
    const block = draw(ids.map((id) => aLesson({ id, date: SUNDAY, hour: 17 })))('Student A');
    const [time, student, teacher, status] = lines(block);
    expect(time?.textContent).toBe('5:00 م');
    expect(time?.querySelector('svg')).toBeNull();
    expect(student?.querySelector('svg')).toBeTruthy();
    expect([student?.textContent, teacher?.textContent, status?.textContent]).toEqual([
      'Student A',
      'Teacher B',
      'مؤكدة',
    ]);
    for (const line of lines(block).slice(1)) expect(line.className).toContain('truncate');
    expect(block.getAttribute('aria-label')).toContain('Student A مع Teacher B');
  });

  it('wraps the time on its own line instead of ending it in an ellipsis', () => {
    const ids = ['A', 'B'];
    const block = draw(ids.map((id) => aLesson({ id, date: SUNDAY, hour: 10 })))('Student A');
    const classes = (lines(block)[0]?.className ?? '').split(' ');
    expect(classes).toContain('break-words');
    expect(classes).not.toContain('truncate');
  });

  it('wraps lines that do not fit out of the box instead of slicing them', () => {
    const block = draw([aLesson({ id: 'A', date: SUNDAY, hour: 17, minutes: 30 })])('Student A');
    for (const name of ['flex-col', 'flex-wrap', 'gap-x-2', 'overflow-hidden']) {
      expect(block.className.split(' ')).toContain(name);
    }
    for (const line of lines(block)) expect(line.className).toContain('w-full');
  });

  it('keeps the time and students on one line when a block has its column alone', () => {
    const block = draw([aLesson({ id: 'A', date: SUNDAY, hour: 17 })])('Student A');
    expect(lines(block)[0]?.textContent).toContain('Student A');
    expect(lines(block)).toHaveLength(3);
  });
});
