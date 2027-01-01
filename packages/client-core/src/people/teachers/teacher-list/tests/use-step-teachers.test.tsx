// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ListedCard, TeacherLists } from '../teacher-list.types';
import { useStepTeachers } from '../use-step-teachers';

const words = { listNote: 'NOTE', nobody: 'NOBODY', hersNote: '', hersStays: '', hers: '' };
const lists = (data?: ListedCard[]): TeacherLists<ListedCard> => ({
  ...{ data, isPending: data === undefined, isError: false, refetch: vi.fn() },
});
const step = (hers?: ListedCard[], anybody?: ListedCard[]) =>
  renderHook(() =>
    useStepTeachers({
      ...{ teachers: lists(hers), forAnybody: lists(anybody), asked: null },
      ...{ words, none: 'NONE' },
    }),
  ).result.current;

describe('useStepTeachers: the teacher step of a booking (R-OPEN-02)', () => {
  it('a girl’s women, with the line that says why', () => {
    const hers: ListedCard[] = [{ id: 'huda', girl_list: 'women_only' }];
    expect(step(hers, [])).toMatchObject({ data: hers, note: 'NOTE', showsGender: false });
    expect(step(hers, []).empty).toBeUndefined();
  });

  it('nobody for her although teachers are there: the rule is why', () => {
    expect(step([], [{ id: 'omar' }]).empty).toBe('NOBODY');
  });

  it('nobody at all: the page’s own word, and nothing before both answers are in', () => {
    expect(step([], []).empty).toBe('NONE');
    expect(step([]).empty).toBeUndefined();
    expect(step().isPending).toBe(true);
  });
});
