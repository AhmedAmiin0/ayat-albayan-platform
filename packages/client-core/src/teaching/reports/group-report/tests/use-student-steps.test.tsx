// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useStudentSteps } from '../use-student-steps';

const UNTIL = '2026-10-04T15:30:00.000Z';
const entry = (id: string, status: 'draft' | 'submitted' = 'draft') => ({
  student: { id, name: `name-${id}`, code: `AB-${id}` },
  report: { status },
});
const open = (entries = [entry('a'), entry('b')], asked?: string) =>
  renderHook((p: { entries: typeof entries }) => useStudentSteps({ ...p, asked }), {
    initialProps: { entries },
  });
type Row = ReturnType<typeof open>['result'];
const answer = (row: Row, student_id: string) =>
  act(() => row.current.sent({ student_id, edit_until: UNTIL }));
const names = (row: Row) => row.current.missing.map((s) => s.name);

describe('useStudentSteps', () => {
  it('opens one student at a time and a press opens another', () => {
    const { result } = open();
    expect(result.current.current?.id).toBe('a');
    act(() => result.current.pick('b'));
    expect(result.current.current?.id).toBe('b');
    expect(result.current.turn).toBe(0);
  });

  it('after a send: says for whom and until when, and opens the next', () => {
    const { result } = open();
    answer(result, 'a');
    expect(result.current).toMatchObject({
      current: { id: 'b' },
      turn: 1,
      sentCount: 1,
      notice: { name: 'name-a', editUntil: UNTIL },
    });
    expect(names(result)).toEqual(['name-b']);
  });

  it('the last send leaves nobody and stays on that student', () => {
    const { result } = open([entry('a', 'submitted'), entry('b')]);
    answer(result, 'b');
    expect(result.current).toMatchObject({
      current: { id: 'b' },
      notice: { name: 'name-b' },
      missing: [],
      asks: false,
    });
  });

  it('a saved correction of a sent report moves nobody', () => {
    const { result } = open([entry('a', 'submitted'), entry('b')], 'a');
    answer(result, 'a');
    expect(result.current).toMatchObject({ current: { id: 'a' }, turn: 0, notice: null });
  });

  it('a send that ends after the teacher went to a third student leaves them there', () => {
    const { result } = open([entry('a'), entry('b'), entry('c')]);
    act(() => result.current.pick('c'));
    answer(result, 'a');
    expect(result.current).toMatchObject({ current: { id: 'c' }, turn: 0 });
    expect(names(result)).toEqual(['name-b', 'name-c']);
  });

  it('the line after a send follows who is missing now, also sent on another device', () => {
    const { result, rerender } = open();
    answer(result, 'a');
    rerender({ entries: [entry('a', 'submitted'), entry('b', 'submitted')] });
    expect(result.current.notice?.name).toBe('name-a');
    expect(result.current.missing).toEqual([]);
  });

  it('asks on leaving only between the first send and the last', () => {
    const { result } = open();
    expect(result.current.asks).toBe(false);
    answer(result, 'a');
    expect(result.current.asks).toBe(true);
    answer(result, 'b');
    expect(result.current.asks).toBe(false);
  });

  it('one student: the page stays where the teacher is after the send', () => {
    const { result } = open([entry('a')]);
    answer(result, 'a');
    expect(result.current).toMatchObject({ current: { id: 'a' }, turn: 0, sentCount: 1 });
  });

  it('a lesson with one student asks nothing, whatever its form is busy with', () => {
    const { result } = open([entry('a')]);
    act(() => result.current.tell('a', 'failed'));
    expect(result.current.asks).toBe(false);
  });

  it('a first send refused for good asks, and staying opens that form', () => {
    const { result } = open([entry('a'), entry('b')], 'b');
    act(() => result.current.tell('a', 'refused'));
    expect(result.current.asks).toBe(true);
    act(() => result.current.stay());
    expect(result.current.current?.id).toBe('a');
  });

  it('the open student taken off the lesson: another form shows, never an empty page', () => {
    const { result, rerender } = open([entry('a'), entry('b'), entry('c')], 'b');
    expect(result.current.current?.id).toBe('b');
    rerender({ entries: [entry('a'), entry('c')] });
    expect(result.current.current?.id).toBe('a');
  });

  it('a send on its way: asks about the others, then not again once it is the last', () => {
    const { result } = open();
    act(() => result.current.tell('a', 'sending'));
    expect(result.current.asks).toBe(true);
    expect(names(result)).toEqual(['name-b']);
    act(() => result.current.tell('b', 'sending'));
    expect(result.current.asks).toBe(false);
  });

  it('a refused send asks, and staying opens that form', () => {
    const { result } = open([entry('a'), entry('b')], 'b');
    act(() => result.current.tell('a', 'failed'));
    expect(result.current.asks).toBe(true);
    act(() => result.current.stay());
    expect(result.current).toMatchObject({ current: { id: 'a' }, turn: 1 });
  });

  it('staying opens the correction that was not sent, else the one who is missing', () => {
    const { result } = open([entry('a', 'submitted'), entry('b'), entry('c', 'submitted')], 'a');
    act(() => result.current.stay());
    expect(result.current).toMatchObject({ current: { id: 'b' }, turn: 1 });
    act(() => result.current.tell('c', 'edited'));
    act(() => result.current.stay());
    expect(result.current.current?.id).toBe('c');
    act(() => result.current.tell('c', null));
    expect(result.current.steps[2]?.state).toBe('sent');
  });
});
