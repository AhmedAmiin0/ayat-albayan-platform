import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { readerOf } from '@/common/settings/settings.fakes';
import { GoogleSyncAcademySettings } from '@/modules/platform/google-sync/sync/google-sync.settings';
import { GoogleSyncSource } from '@/modules/platform/google-sync/sync/google-sync.source';

const row = (rule: object | null) => ({
  id: 'l1',
  teacher_id: 't1',
  starts_at: '2026-12-28T14:00:00Z',
  ends_at: '2026-12-28T14:45:00Z',
  status: 'scheduled',
  meeting_link: 'https://meet.google.com/abc-defg-hij',
  makeup_of_id: null,
  teacher: { display_name_ar: 'Teacher A', meeting_mode: 'link', calendar_owner_changed_at: null },
  rule,
  lesson_students: [{ student: { name: 'Child', guardians: { phone_e164: '+966500000001' } } }],
});

const sourceOf = (rule: object | null) => {
  const f = fakeDb({
    lessons: [{ data: row(rule) }],
    v_calendar_managed_lessons: [{ data: { id: 'l1', platform_origin: true } }],
  });
  return { ...f, source: new GoogleSyncSource(f.db, readerOf(GoogleSyncAcademySettings)) };
};

describe('GoogleSyncSource.lesson', () => {
  it('a private lesson stays a lesson of the package', async () => {
    const { source } = sourceOf({ byday: [1], package: 'monthly', counted_on: 'package' });
    const read = await source.lesson('l1');
    expect(read).toMatchObject({ origin: true, managed: true, lesson: { kind: 'package', byday: [1] } });
  });

  it('a lesson of a group course is told apart by what its rule counts on', async () => {
    const { source, argsOf } = sourceOf({ byday: [1], package: null, counted_on: 'seat' });
    expect((await source.lesson('l1'))?.lesson.kind).toBe('group');
    expect(String(argsOf('lessons', 'select')?.[0])).toContain('(byday, package, counted_on)');
  });
});
