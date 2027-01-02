// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useStudentSteps } from '../use-student-steps';

const entry = (id: string, status: 'draft' | 'submitted' = 'draft') => ({
  student: { id, name: `name-${id}` },
  report: { status },
});
const open = (entries = [entry('a'), entry('b')], asked?: string) =>
  renderHook(() => useStudentSteps({ entries, asked }));

describe('useStudentSteps', () => {
  it('opens one student at a time and a press opens another', () => {
    const { result } = open();
    expect(result.current.current).toBe('a');
    act(() => result.current.pick('b'));
    expect(result.current.current).toBe('b');
    expect(result.current.turn).toBe(0);
  });

  it('after a send: says for whom and who is left, and opens the next', () => {
    const { result } = open();
    act(() => result.current.sent('a'));
    expect(result.current).toMatchObject({
      current: 'b',
      turn: 1,
      sentCount: 1,
      notice: { name: 'name-a', left: ['name-b'] },
    });
  });

  it('the last send leaves nobody and stays on that student', () => {
    const { result } = open([entry('a', 'submitted'), entry('b')]);
    act(() => result.current.sent('b'));
    expect(result.current).toMatchObject({ current: 'b', notice: { name: 'name-b', left: [] } });
    expect(result.current.asks).toBe(false);
  });

  it('a saved correction of a sent report moves nobody', () => {
    const { result } = open([entry('a', 'submitted'), entry('b')], 'a');
    act(() => result.current.sent('a'));
    expect(result.current).toMatchObject({ current: 'a', turn: 0, notice: null });
  });

  it('a send that ends after the teacher went to a third student leaves them there', () => {
    const { result } = open([entry('a'), entry('b'), entry('c')]);
    act(() => result.current.pick('c'));
    act(() => result.current.sent('a'));
    expect(result.current).toMatchObject({ current: 'c', turn: 0 });
    expect(result.current.notice?.left).toEqual(['name-b', 'name-c']);
  });

  it('asks on leaving only between the first send and the last', () => {
    const { result } = open();
    expect(result.current.asks).toBe(false);
    act(() => result.current.sent('a'));
    expect(result.current.asks).toBe(true);
    act(() => result.current.sent('b'));
    expect(result.current.asks).toBe(false);
  });

  it('the open student taken off the lesson: another form shows, never an empty page', () => {
    const all = [entry('a'), entry('b'), entry('c')];
    const { result, rerender } = renderHook(
      ({ entries }) => useStudentSteps({ entries, asked: 'b' }),
      { initialProps: { entries: all } },
    );
    expect(result.current.current).toBe('b');
    rerender({ entries: [entry('a'), entry('c')] });
    expect(result.current.current).toBe('a');
  });

  it('«write it now» opens the one who is missing', () => {
    const { result } = open([entry('a', 'submitted'), entry('b')], 'a');
    act(() => result.current.writeMissing());
    expect(result.current).toMatchObject({ current: 'b', turn: 1 });
  });
});
