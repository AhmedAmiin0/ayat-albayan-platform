// @vitest-environment jsdom
import { EMPTY_BOARD, type BoardState } from '@ab/client-core/board';
import { aStroke } from '@ab/shared/testing';
import { act } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { boardChannel } from './board-channel.fixture';

const TEACHER = { identity: 'teacher', role: 'teacher' } as const;
const ADMIN = { identity: 'admin', role: 'admin' } as const;
const STUDENT = { identity: 'student', role: 'guest' } as const;

const drawn: BoardState = {
  ...EMPTY_BOARD,
  open: true,
  strokes: [
    aStroke().id('t1').by('teacher').build(),
    aStroke().id('s1').by('student').build(),
  ],
};
const DRAWN = [true, ['t1', 's1']];
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('asking for the board on LiveKit', () => {
  it('once for a page, and whoever holds the board answers', () => {
    const channel = boardChannel(false);
    channel.page(STUDENT, drawn).goes('connected');
    const teacher = channel.page(TEACHER);
    teacher.goes('connected');
    teacher.goes('reconnecting');
    teacher.goes('connected');
    wait(60_000);
    expect(channel.sent).toEqual([
      'student > all: sync-request',
      'teacher > all: sync-request',
      'student > teacher: sync',
    ]);
  });
});

describe.each([
  ['LiveKit', false],
  ['Agora', true],
])('a teacher’s page that has just been loaded again on %s', (_name, scarce) => {
  it('takes no board from a student who reconnects', () => {
    const channel = boardChannel(scarce);
    const student = channel.page(STUDENT, drawn);
    student.goes('connected');
    channel.page(TEACHER).goes('connected');
    student.goes('reconnecting');
    student.goes('connected');
    wait(60_000);
    expect(student.shows()).toEqual(DRAWN);
  });
});

describe('asking for the board on Agora', () => {
  it('again until the teacher, who was away at the first request, answers', () => {
    const channel = boardChannel(true);
    const teacher = channel.page(TEACHER, drawn);
    teacher.goes('connected');
    teacher.goes('reconnecting');
    const student = channel.page(STUDENT);
    student.goes('connected');
    expect(student.shows()).toEqual([false, []]);
    teacher.goes('connected');
    wait(3000);
    expect(student.shows()).toEqual(DRAWN);
    const before = channel.sent.length;
    wait(60_000);
    expect(channel.sent).toHaveLength(before);
  });

  it('of the next staff seat while the first is lost but still counted as present', () => {
    const channel = boardChannel(true);
    const teacher = channel.page(TEACHER, drawn);
    [teacher, channel.page(ADMIN, drawn)].forEach((page) => page.goes('connected'));
    teacher.goes('reconnecting');
    const student = channel.page(STUDENT);
    student.goes('connected');
    expect(student.shows()).toEqual([false, []]);
    wait(3000);
    expect(student.shows()).toEqual(DRAWN);
  });

  it('once more when a staff seat comes in', () => {
    const channel = boardChannel(true);
    const student = channel.page(STUDENT);
    student.goes('connected');
    wait(60_000);
    channel.page(TEACHER, drawn).goes('connected');
    student.sees({ t: 'joined', who: TEACHER });
    expect(student.shows()).toEqual(DRAWN);
  });
});
