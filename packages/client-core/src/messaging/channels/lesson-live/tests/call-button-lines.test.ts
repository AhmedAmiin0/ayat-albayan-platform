import { describe, expect, it, vi } from 'vitest';
import { callButtonLines, callPress } from '../call-button-lines';

const LESSON = 'a1111111-1111-4111-8111-111111111111';
const words = {
  call: 'Call',
  nextLesson: 'Next lesson {time}',
  noLesson: 'No lesson ahead',
  openUntil: 'Open until {time}',
};
const ctx = { words, timeText: (iso: string) => `<${iso}>` };

describe('callButtonLines', () => {
  it('loading: a quiet disabled button with no note', () => {
    expect(callButtonLines({ kind: 'loading' }, ctx)).toEqual({
      enabled: false,
      label: 'Call',
      note: null,
      lessonId: null,
    });
  });

  it('inside the window: enabled, with the window end', () => {
    const state = { kind: 'enabled' as const, lessonId: LESSON, endsAt: 'E' };
    expect(callButtonLines(state, ctx)).toEqual({
      enabled: true,
      label: 'Call',
      note: 'Open until <E>',
      lessonId: LESSON,
    });
  });

  it('before the window: disabled with the next lesson time', () => {
    const state = {
      ...{ kind: 'disabled' as const, reason: 'before_window' as const, lessonId: LESSON },
      ...{ startsAt: 'S', opensAt: 'O' },
    };
    expect(callButtonLines(state, ctx)).toMatchObject({
      enabled: false,
      note: 'Next lesson <S>',
      lessonId: null,
    });
  });

  it('no lesson ahead: disabled, says so', () => {
    const state = { kind: 'disabled' as const, reason: 'no_lesson' as const };
    expect(callButtonLines(state, ctx)).toMatchObject({ enabled: false, note: 'No lesson ahead' });
  });
});

describe('callPress', () => {
  it('opens the lesson an enabled button names; a disabled one does nothing', () => {
    const onCall = vi.fn();
    const state = { kind: 'enabled' as const, lessonId: LESSON, endsAt: 'E' };
    callPress(callButtonLines(state, ctx), onCall)();
    callPress(callButtonLines({ kind: 'loading' }, ctx), onCall)();
    expect(onCall.mock.calls).toEqual([[LESSON]]);
  });
});
