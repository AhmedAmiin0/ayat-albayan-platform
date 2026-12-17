import type { ChannelRunningLesson, PortalLesson } from '@ab/shared';

const LESSON_ID = '22222222-2222-4222-8222-222222222222';
const SERVER_NOW = '2026-12-17T16:20:00.000Z';

interface PortalLessonBuilder {
  pending: (proposed: string) => PortalLessonBuilder;
  rejected: () => PortalLessonBuilder;
  group: () => PortalLessonBuilder;
  withoutFamily: () => PortalLessonBuilder;
  build: () => PortalLesson;
}

interface RunningReadBuilder {
  idle: () => RunningReadBuilder;
  startedMinutesAgo: (minutes: number) => RunningReadBuilder;
  inside: () => RunningReadBuilder;
  build: () => ChannelRunningLesson;
}

/** A student's own lesson tomorrow, needing confirmation, with no request on it. */
export function aPortalLesson(): PortalLessonBuilder {
  let lesson: PortalLesson = {
    id: LESSON_ID,
    starts_at: '2026-11-17T15:30:00.000Z',
    ends_at: '2026-11-17T16:15:00.000Z',
    status: 'scheduled',
    teacher: { display_name_ar: 'فاطمة', display_name_en: null },
    way_in: 'classroom',
    meeting_url: null,
    window: {
      state: 'early',
      opens_at: '2026-11-17T15:15:00.000Z',
      closes_at: '2026-11-17T16:15:00.000Z',
    },
    family: { group: false, counts: false, request: null },
  };
  const request = (status: 'pending' | 'rejected', proposed: string) => ({
    id: 'r1',
    status,
    proposed_starts_at: proposed,
    note: null,
    decision_note: null,
    decided_at: null,
  });
  const builder: PortalLessonBuilder = {
    pending: (proposed: string) => {
      const waiting = request('pending', proposed);
      lesson = { ...lesson, family: { group: false, counts: false, request: waiting } };
      return builder;
    },
    rejected: () => {
      const declined = request('rejected', '2026-11-18T14:30:00.000Z');
      lesson = { ...lesson, family: { group: false, counts: false, request: declined } };
      return builder;
    },
    group: () => {
      lesson = { ...lesson, family: { group: true, counts: false, request: null } };
      return builder;
    },
    withoutFamily: () => {
      const { family: _family, ...rest } = lesson;
      lesson = rest;
      return builder;
    },
    build: (): PortalLesson => lesson,
  };
  return builder;
}

/** The chat's running-lesson read at SERVER_NOW. */
export function aRunningRead(): RunningReadBuilder {
  let read: ChannelRunningLesson = { running: null, server_now: SERVER_NOW };
  const builder: RunningReadBuilder = {
    idle: () => builder,
    startedMinutesAgo: (minutes: number) => {
      const started = new Date(Date.parse(SERVER_NOW) - minutes * 60_000).toISOString();
      read = {
        ...read,
        running: {
          lesson_id: LESSON_ID,
          started_at: started,
          ends_at: '2026-12-17T16:45:00.000Z',
          inside: false,
        },
      };
      return builder;
    },
    inside: () => {
      read = { ...read, running: read.running && { ...read.running, inside: true } };
      return builder;
    },
    build: (): ChannelRunningLesson => read,
  };
  return builder;
}
