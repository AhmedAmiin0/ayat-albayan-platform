import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { boardGreeter } from '..';
import { EMPTY_BOARD } from '../../model';
import { GUARDIAN, STUDENT, TEACHER } from './board-lesson';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('who an early change still goes to', () => {
  const open = { t: 'open', open: true } as const;

  function opened() {
    const send = vi.fn();
    const board = () => ({ ...EMPTY_BOARD, open: true });
    const greet = boardGreeter({ me: TEACHER, board, send });
    greet.hear({ t: 'here', who: GUARDIAN });
    greet.hear({ t: 'here', who: STUDENT });
    greet.said(open);
    return { greet, send };
  }

  it('those who were here first, all in one message, for ten seconds', () => {
    const { send } = opened();
    vi.advanceTimersByTime(20_000);
    const everyone = [open, [GUARDIAN.identity, STUDENT.identity]];
    expect(send.mock.calls).toEqual([everyone, everyone, everyone, everyone, everyone]);
  });

  it('nobody, once they have left', () => {
    const { greet, send } = opened();
    greet.hear({ t: 'left', who: GUARDIAN });
    greet.hear({ t: 'left', who: STUDENT });
    vi.advanceTimersByTime(20_000);
    expect(send).not.toHaveBeenCalled();
  });

  it('nobody, once this viewer has left', () => {
    const { greet, send } = opened();
    greet.stop();
    vi.advanceTimersByTime(20_000);
    expect(send).not.toHaveBeenCalled();
  });
});
