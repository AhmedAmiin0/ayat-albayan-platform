import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { boardAsker, type BoardPresence } from '..';

const TEACHER = { identity: 't', role: 'teacher' } as const;
const STUDENT = { identity: 's', role: 'guest' } as const;

function asking(hasStaff = true) {
  const asks: number[] = [];
  const asker = boardAsker({ ask: (tries) => asks.push(tries), hasStaff: () => hasStaff });
  asker.start();
  return { asker, asks };
}
const event = (t: BoardPresence['t'], who: BoardPresence['who']): BoardPresence => ({ t, who });

describe('asking for the board until it is told', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('again after 3 and 10 s, each time counting on, then no more', () => {
    const { asks } = asking();
    expect(asks).toEqual([0]);
    vi.advanceTimersByTime(3000);
    expect(asks).toEqual([0, 1]);
    vi.advanceTimersByTime(60_000);
    expect(asks).toEqual([0, 1, 2]);
  });

  it('not again once a staff seat answered', () => {
    const { asker, asks } = asking();
    asker.answered(TEACHER);
    asker.hear(event('joined', TEACHER));
    vi.advanceTimersByTime(60_000);
    expect(asks).toEqual([0]);
  });

  it('a student’s own strokes answer only where no staff seat could', () => {
    const answeredBy = (hasStaff: boolean) => {
      const { asker, asks } = asking(hasStaff);
      asker.answered(STUDENT);
      vi.advanceTimersByTime(60_000);
      return asks.length;
    };
    expect([answeredBy(true), answeredBy(false)]).toEqual([3, 1]);
  });

  it('a staff seat that comes or goes starts it over, a student does not', () => {
    const { asker, asks } = asking();
    vi.advanceTimersByTime(60_000);
    asker.hear(event('left', TEACHER));
    asker.hear(event('joined', STUDENT));
    asker.hear(event('here', TEACHER));
    vi.advanceTimersByTime(60_000);
    expect(asks).toEqual([0, 1, 2, 0, 1, 2]);
  });

  it('stops with the connection', () => {
    const { asker, asks } = asking();
    asker.stop();
    vi.advanceTimersByTime(60_000);
    expect(asks).toEqual([0]);
  });
});
