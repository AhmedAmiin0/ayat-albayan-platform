import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import {
  cancelDone,
  cancelTitle,
} from '@/features/teaching/schedule/reschedule/CancelForm/cancel-done';

describe('cancelDone', () => {
  it('names the one lesson or the whole series', () => {
    expect(cancelDone(false, 'one')).toBe(t.lessons.cancelled);
    expect(cancelDone(false, 'rule')).toBe(t.lessons.seriesCancelled);
  });

  it('says corrected whatever the scope when it corrects a lesson', () => {
    expect(cancelDone(true, 'one')).toBe(t.lessons.correct.done);
    expect(cancelDone(true, 'rule')).toBe(t.lessons.correct.done);
  });
});

describe('cancelTitle', () => {
  it('titles a correction apart from a cancel', () => {
    expect(cancelTitle(true)).toBe(t.lessons.correct.title);
    expect(cancelTitle(false)).toBe(t.lessons.cancelTitle);
  });
});
