// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { STUDENT, TEACHER } from '../../testing/mushaf-state.builder';
import { createMushafStore } from '../mushaf-store';
import {
  useMushafLastMark,
  useMushafMarks,
  useMushafPage,
  useMushafStatus,
} from '../use-mushaf-status';

describe('mushaf status hooks', () => {
  it('shows a leader the frame, the marks and the last mark', () => {
    const mushaf = createMushafStore(TEACHER, 3);
    const { result } = renderHook(() => ({
      status: useMushafStatus(mushaf),
      marks: useMushafMarks(mushaf),
      last: useMushafLastMark(mushaf),
    }));
    act(() => {
      mushaf.open();
      mushaf.mark('2:2:2', 'note');
      mushaf.mark('2:1:1', 'mistake');
    });
    expect(result.current.status).toEqual({
      open: true,
      page: 3,
      leaderPage: 3,
      follow: false,
      studentPerm: false,
      browsing: false,
      leads: true,
      canPoint: true,
    });
    expect(result.current.marks.map((m) => m.word)).toEqual(['2:1:1', '2:2:2']);
    expect(result.current.last).toEqual({ w: '2:1:1', k: 'mistake' });
  });

  it('shows a browsing student their own page and the permission', () => {
    const mushaf = createMushafStore(STUDENT);
    const { result } = renderHook(() => ({
      status: useMushafStatus(mushaf),
      page: useMushafPage(mushaf),
    }));
    act(() => {
      mushaf.receive({ t: 'open', on: true, p: 8 }, TEACHER);
      mushaf.receive({ t: 'perm', student: true }, TEACHER);
      mushaf.next();
    });
    expect(result.current.page).toBe(9);
    expect(result.current.status).toMatchObject({
      page: 9,
      leaderPage: 8,
      browsing: true,
      leads: false,
      canPoint: true,
    });
  });
});
