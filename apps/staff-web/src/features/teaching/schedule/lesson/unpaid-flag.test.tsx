import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TeacherLessonCard } from '@/features/teaching/teacher/lessons/TeacherLessonCard';
import { TeacherLessonRow } from '@/features/teaching/teacher/lessons/TeacherLessonRow';
import { t } from '@ab/web-kit';
import { JOUD, lesson, SUHAILA } from './lesson-fixture';
import { LessonChip } from './LessonChip';
import { LessonDetails } from './LessonDetails';
import { configWrapper } from '@ab/web-kit/testing';

// R-SUB-02: the API sets students[].unpaid on upcoming lessons; every staff surface says so, a
// teacher's never does, even if the flag reached her (a page open since before the api dropped it).
const FLAG = t.subscriptions.unpaidFlag;
const flagged = lesson({ students: [{ ...SUHAILA, unpaid: true }, JOUD] });
const clear = lesson({ students: [SUHAILA, JOUD] });

const teacherProps = { tz: 'Africa/Cairo', onDone: vi.fn() };

function drawer(l = flagged) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LessonDetails lesson={l} />
    </QueryClientProvider>,
  );
}

describe('«الباقة غير مدفوعة» on lessons (R-SUB-02)', () => {
  it('the week grid chip shows one flag when any student is flagged', () => {
    const wrapper = configWrapper();
    const { rerender } = render(<LessonChip lesson={flagged} onOpen={vi.fn()} />, { wrapper });
    expect(screen.getAllByText(FLAG)).toHaveLength(1);
    rerender(<LessonChip lesson={clear} onOpen={vi.fn()} />);
    expect(screen.queryByText(FLAG)).toBeNull();
  });

  it('the drawer flags the student, not the lesson', () => {
    drawer();
    const chip = screen.getByText(FLAG);
    expect(chip.closest('span.me-3')?.textContent).toContain(SUHAILA.name);
    expect(chip.closest('span.me-3')?.textContent).not.toContain(JOUD.name);
  });

  it('the teacher card and row never show it', () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <TeacherLessonCard lesson={flagged} fallbackLink={null} {...teacherProps} />
        <ul>
          <TeacherLessonRow lesson={flagged} onOpen={vi.fn()} {...teacherProps} />
        </ul>
      </QueryClientProvider>,
    );
    expect(screen.getAllByText(new RegExp(SUHAILA.name)).length).toBeGreaterThanOrEqual(2);
    expect(screen.queryAllByText(new RegExp(FLAG))).toHaveLength(0);
  });

  it('a lesson with nobody flagged shows nothing', () => {
    drawer(clear);
    expect(screen.getByText(new RegExp(SUHAILA.name))).toBeTruthy();
    expect(screen.queryByText(new RegExp(FLAG))).toBeNull();
  });
});
