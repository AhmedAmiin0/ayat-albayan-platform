import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { GoogleSyncSource } from '@/modules/platform/google-sync/sync/google-sync.source';
import type { GoogleSyncAcademySettings } from '@/modules/platform/google-sync/sync/google-sync.settings';

// The event keeps the lesson's stored link; a platform lesson also names our classroom.

const MEET = 'https://meet.google.com/abc-defg-hij';
const row = (meeting_mode: string | null) => ({
  id: 'lesson-1',
  teacher_id: 't-1',
  starts_at: '2026-10-25T14:00:00+00:00',
  ends_at: '2026-10-25T14:45:00+00:00',
  status: 'confirmed',
  meeting_link: MEET,
  makeup_of_id: null,
  teacher: { display_name_ar: 'أبرار', meeting_mode, calendar_owner_changed_at: null },
  rule: { byday: [6], package: 'p8' },
  lesson_students: [],
});

const read = async (mode: string | null, auto = false) => {
  const { db } = fakeDb({
    lessons: [{ data: row(mode) }],
    v_calendar_managed_lessons: [{ data: { id: 'lesson-1', platform_origin: true } }],
  });
  const settings = { read: async () => ({ meeting_link_auto: auto }) };
  const source = new GoogleSyncSource(db, settings as unknown as GoogleSyncAcademySettings);
  return (await source.lesson('lesson-1'))?.lesson;
};

describe('GoogleSyncSource.lesson: the event’s links', () => {
  beforeEach(() => vi.stubEnv('WEB_ORIGIN', 'https://app.example/, http://localhost:5173'));
  afterEach(() => vi.unstubAllEnvs());

  it.each([
    ['a platform teacher', 'platform', false],
    ['the academy default on', null, true],
  ])('%s: the Meet link stays, the classroom is named too', async (_name, mode, auto) => {
    expect(await read(mode, auto)).toMatchObject({
      link: MEET,
      classroom: 'https://app.example/classroom/lesson-1',
    });
  });

  it.each([
    ['a static teacher', 'static', true],
    ['the academy default off', null, false],
  ])('%s: the Meet link alone', async (_name, mode, auto) => {
    expect(await read(mode, auto)).toMatchObject({ link: MEET, classroom: null });
  });
});
