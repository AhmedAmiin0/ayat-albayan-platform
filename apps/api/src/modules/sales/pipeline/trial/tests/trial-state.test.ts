import { describe, expect, it } from 'vitest';
import { aTrialLesson } from '@/modules/sales/pipeline/trial/trial-lesson.builder';
import { trialState } from '@/modules/sales/pipeline/trial/trial-state';

// docs/77-crm-pipeline-plan «The facts»: the first match wins: any upcoming → ahead; any
// attended → attended; any awaiting → awaiting; any absent or cancelled → missed; else none. A
// moved lesson is skipped.

const NOW = new Date('2026-12-30T10:00:00.000Z');
const inHours = (h: number) => new Date(NOW.getTime() + h * 3_600_000).toISOString();

describe('trialState', () => {
  it('is none with no trial lesson', () => {
    expect(trialState([], NOW)).toEqual({ state: 'none', starts_at: null, ends_at: null });
  });

  it('is ahead for an open lesson still to start, with the earliest one', () => {
    const later = aTrialLesson().startingAt(inHours(48)).build();
    const sooner = aTrialLesson().startingAt(inHours(24)).build();
    expect(trialState([later, sooner], NOW)).toMatchObject({
      state: 'ahead',
      starts_at: sooner.starts_at,
    });
  });

  it('is awaiting from the start of an open lesson, its times kept', () => {
    const running = aTrialLesson().startingAt(inHours(-0.25)).build();
    expect(trialState([running], NOW)).toEqual({
      state: 'awaiting',
      starts_at: running.starts_at,
      ends_at: running.ends_at,
    });
  });

  it('names the lesson of the state it answers, not an earlier one of another state', () => {
    const missed = aTrialLesson().startingAt(inHours(-72)).withStatus('no_show').build();
    const running = aTrialLesson().startingAt(inHours(-0.25)).build();
    expect(trialState([missed, running], NOW)).toMatchObject({ starts_at: running.starts_at });
    const held = aTrialLesson().startingAt(inHours(-24)).held().build();
    expect(trialState([missed, held], NOW)).toMatchObject({
      state: 'attended',
      ends_at: held.ends_at,
    });
  });

  it('is attended after a held lesson, even when a second one was cancelled', () => {
    const held = aTrialLesson().startingAt(inHours(-48)).held().build();
    const cancelled = aTrialLesson()
      .startingAt(inHours(-24))
      .withStatus('cancelled_by_admin')
      .build();
    expect(trialState([held, cancelled], NOW).state).toBe('attended');
  });

  it('prefers a lesson ahead over an attended one', () => {
    const held = aTrialLesson().startingAt(inHours(-48)).held().build();
    const next = aTrialLesson().startingAt(inHours(24)).build();
    expect(trialState([held, next], NOW).state).toBe('ahead');
  });

  it('is missed after an absence, a no-show or a cancellation only', () => {
    const absent = aTrialLesson().startingAt(inHours(-48)).held().absent().build();
    const noShow = aTrialLesson().startingAt(inHours(-48)).withStatus('no_show').build();
    const cancelled = aTrialLesson()
      .startingAt(inHours(24))
      .withStatus('cancelled_by_admin')
      .build();
    for (const lesson of [absent, noShow, cancelled])
      expect(trialState([lesson], NOW).state).toBe('missed');
  });

  it('skips a moved lesson: a trial given a new time stays ahead', () => {
    const moved = aTrialLesson().startingAt(inHours(-24)).withStatus('rescheduled').build();
    const fresh = aTrialLesson().startingAt(inHours(24)).build();
    expect(trialState([moved], NOW).state).toBe('none');
    expect(trialState([moved, fresh], NOW).state).toBe('ahead');
  });
});
