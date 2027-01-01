import { describe, expect, it } from 'vitest';
import { stepLines } from '../step-lines';

const WORDS = {
  count: '{sent}/{total}',
  sentLeft: '{name} sent, left: {left}',
  allSent: 'all sent',
  leave: { body: 'waiting: {left}' },
};
const step = (name: string, sent: boolean) => ({ id: name, name, sent });
const lines = (left: string[] | null) =>
  stepLines(
    {
      steps: [step('a', true), step('b', false), step('c', false)],
      missing: [step('b', false), step('c', false)],
      sentCount: 1,
      notice: left && { name: 'a', left },
    },
    { words: WORDS, separator: ', ' },
  );

describe('stepLines: what the row says', () => {
  it('counts the sent ones and names everybody who waits', () => {
    expect(lines(null)).toEqual({ count: '1/3', notice: '', leaving: 'waiting: b, c' });
  });

  it('after a send: for whom, and who is left; the last one says all are sent', () => {
    expect(lines(['b', 'c']).notice).toBe('a sent, left: b, c');
    expect(lines([]).notice).toBe('all sent');
  });
});
