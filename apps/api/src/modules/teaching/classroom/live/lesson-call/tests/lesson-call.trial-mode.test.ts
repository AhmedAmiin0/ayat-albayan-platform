import { describe, expect, it } from 'vitest';
import { callRefusal } from '@/modules/teaching/classroom/live/lesson-call/lesson-call.rules';
import { aLesson, facts } from './lesson-call.builder';

// A trial follows trial_lessons_platform, every other lesson meeting_link_auto; a teacher's own
// meeting_mode wins over both. Only a lesson held in our room is rung.
const TRIAL_ON = { meeting_link_auto: false, trial_lessons_platform: true };
const TRIAL_OFF = { meeting_link_auto: true, trial_lessons_platform: false };
const academyTrial = () => aLesson().onMeet().trial().with({ meeting_mode: null }).build();
const academyLesson = () => aLesson().onMeet().with({ meeting_mode: null }).build();

describe('the lesson call of a trial lesson', () => {
  it('trial switch on, academy default off: the trial is in our room, so it is rung', () => {
    expect(callRefusal(academyTrial(), facts({ academy: TRIAL_ON }))).toBeNull();
  });

  it('trial switch off, academy default on: the trial is on Meet, so it is never rung', () => {
    expect(callRefusal(academyTrial(), facts({ academy: TRIAL_OFF }))).toBe('call_disabled');
  });

  it('a lesson of a package ignores the trial switch and follows meeting_link_auto', () => {
    expect(callRefusal(academyLesson(), facts({ academy: TRIAL_ON }))).toBe('call_disabled');
    expect(callRefusal(academyLesson(), facts({ academy: TRIAL_OFF }))).toBeNull();
  });

  it("the teacher's own mode wins over the trial switch", () => {
    const fixed = aLesson().onMeet().trial().build();
    expect(callRefusal(fixed, facts({ academy: TRIAL_ON }))).toBe('call_disabled');
    const room = aLesson().onMeet().trial().with({ meeting_mode: 'platform' }).build();
    expect(callRefusal(room, facts({ academy: TRIAL_OFF }))).toBeNull();
  });
});
