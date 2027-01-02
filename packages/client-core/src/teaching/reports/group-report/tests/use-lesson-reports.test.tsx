// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useLessonReports } from '../use-lesson-reports';
import { TEXT } from '../words/tests/step-text.testing';

const entry = (id: string) => ({
  student: { id, name: id.toUpperCase(), code: `AB-${id}` },
  report: { status: 'draft' as const },
});
const open = (...ids: string[]) =>
  renderHook(() => useLessonReports({ entries: ids.map(entry) }, TEXT)).result;

describe('useLessonReports', () => {
  it('one student: no row, no lines and no name on the form', () => {
    const row = open('a');
    expect(row.current).toMatchObject({ open: undefined, lines: null });
    expect(row.current.steps.current?.id).toBe('a');
    expect(row.current.portOf(entry('a')).name).toBeNull();
  });

  it('several: names the open one, and each form gets its own name', () => {
    const row = open('a', 'b');
    expect(row.current.open?.name).toBe('A');
    expect(row.current.lines?.count).toBe('0/2');
    expect(row.current.portOf(entry('b')).name).toBe('B');
    expect(row.current.portOf(entry('gone')).name).toBeNull();
  });

  it('what a form tells its port reaches the lines', () => {
    const row = open('a', 'b');
    act(() => row.current.portOf(entry('a')).tell('a', 'failed'));
    expect(row.current.lines?.failed).toBe('failed A');
    act(() => row.current.portOf(entry('a')).sent({ student_id: 'a', edit_until: null }));
    expect(row.current.lines?.count).toBe('1/2');
    expect(row.current.open?.name).toBe('B');
  });
});
