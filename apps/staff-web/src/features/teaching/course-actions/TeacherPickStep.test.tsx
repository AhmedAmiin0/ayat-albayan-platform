import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import type { ProfileCourseView } from '@ab/shared';
import { TeacherPickStep } from './TeacherPickStep';
import { NEW_T, TEACHERS, VIEW } from './course-actions-fixture';

const [HERS] = TEACHERS;
const MAN = { gender: 'male', girl_list: 'women_only', current_man: true } as const;

const show = (made: ProfileCourseView['girl_list'], teachers = TEACHERS.slice(0, 1)) =>
  render(
    <TeacherPickStep
      view={{ ...VIEW, girl_list: made }}
      teachers={teachers}
      draft={{ teacherId: '', keep: true, from: '2026-10-04' }}
      today="2026-10-03"
      onDraft={vi.fn()}
      onNext={vi.fn()}
    />,
  );

describe('TeacherPickStep: nobody else to move to (R-OPEN-01, R-OPEN-02)', () => {
  it('a girl whose only teacher is the man she has: the decided words, once', () => {
    show(
      'women_only',
      TEACHERS.slice(0, 1).map((card) => ({ ...card, ...MAN })),
    );
    expect(screen.getAllByText(t.genderRule.nobody)).toHaveLength(1);
    expect(screen.queryByText(new RegExp(t.courseActions.teacher.noTeachers))).toBeNull();
    expect(screen.queryByText(new RegExp(t.genderRule.listNote))).toBeNull();
  });

  it('a picked teacher whom the list has left out since is picked no more: «التالي» rests', () => {
    const draft = { teacherId: NEW_T, keep: true, from: '2026-10-04' };
    const step = (teachers: typeof TEACHERS) => (
      <TeacherPickStep
        {...{ view: VIEW, teachers, draft, today: '2026-10-03' }}
        onDraft={vi.fn()}
        onNext={vi.fn()}
      />
    );
    const next = () => screen.getByRole<HTMLButtonElement>('button', { name: t.booking.next });
    const { rerender } = render(step(TEACHERS));
    expect(next().disabled).toBe(false);
    rerender(step(TEACHERS.slice(0, 1)));
    expect(next().disabled).toBe(true);
  });

  it('a girl with nobody in the list at all reads the same words', () => {
    show('women_only', []);
    expect(screen.getAllByText(t.genderRule.nobody)).toHaveLength(1);
  });

  it.each([null, undefined])(
    'a list made as %s: today’s words, and nothing about the rule',
    (made) => {
      show(made);
      expect(screen.getByText(t.courseActions.teacher.noTeachers)).toBeTruthy();
      expect(screen.queryByText(t.genderRule.nobody)).toBeNull();
    },
  );

  it('somebody else is there: no line about an empty list', () => {
    show(
      'women_only',
      TEACHERS.map((card) => ({ ...card, girl_list: 'women_only' as const })),
    );
    expect(screen.queryByText(t.genderRule.nobody)).toBeNull();
    expect(screen.getAllByText(t.genderRule.listNote)).toHaveLength(1);
    expect(screen.getByRole('option', { name: 'مريم' })).toBeTruthy();
    expect(screen.queryByRole('option', { name: HERS?.display_name_ar })).toBeNull();
  });
});
