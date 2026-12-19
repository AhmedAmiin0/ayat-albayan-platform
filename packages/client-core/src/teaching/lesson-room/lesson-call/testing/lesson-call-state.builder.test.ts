import { lessonCallStateSchema } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { aLessonCallState } from './lesson-call-state.builder';

describe('aLessonCallState', () => {
  it('builds states the API schema accepts', () => {
    const states = [
      aLessonCallState().build(),
      aLessonCallState().rang('ringing').build(),
      aLessonCallState().rang('declined').spent().build(),
      aLessonCallState().refused('already_in_room').build(),
    ];
    for (const s of states) expect(lessonCallStateSchema.parse(s)).toEqual(s);
  });

  it('a ring spends one of the day and only an ended ring has its end', () => {
    expect(aLessonCallState().rang('ringing').build()).toMatchObject({ rings_left: 1 });
    expect(aLessonCallState().rang('ringing').build().last?.ended_at).toBeNull();
    expect(aLessonCallState().rang('missed').build().last?.ended_at).not.toBeNull();
    expect(aLessonCallState().spent().rang('missed').build().rings_left).toBe(0);
  });
});
