import { describe, expect, it } from 'vitest';
import type { Db } from '@/common/db/db.module';
import { readerOf } from '@/common/settings/settings.fakes';
import { GoogleSyncAcademySettings } from '@/modules/platform/google-sync/sync/google-sync.settings';
import { GoogleSyncSource } from '@/modules/platform/google-sync/sync/google-sync.source';

const MEET = 'https://meet.example.org/trial';
const CLASSROOM = /\/classroom\/l-1$/;

const lessonRow = (pkg: string | null, meeting_mode: string | null) => ({
  id: 'l-1',
  teacher_id: 't-1',
  starts_at: '2026-12-22T16:00:00.000Z',
  ends_at: '2026-12-22T16:30:00.000Z',
  status: 'confirmed',
  meeting_link: MEET,
  makeup_of_id: null,
  teacher: { display_name_ar: 'أبرار', meeting_mode, calendar_owner_changed_at: null },
  rule: pkg === null ? null : { byday: null, package: pkg },
  lesson_students: [],
});

const fakeDb = (row: ReturnType<typeof lessonRow>): Db => {
  const answer = (table: string) =>
    table === 'lessons' ? row : { id: 'l-1', platform_origin: true };
  const from = (table: string) => {
    const chain = {
      select: () => chain,
      eq: () => chain,
      maybeSingle: async () => ({ data: answer(table), error: null }),
    };
    return chain;
  };
  return { from } as unknown as Db;
};

interface Case {
  pkg: string | null;
  mode?: string | null;
  trial: boolean;
  auto: boolean;
}

async function linkOf({ pkg, mode = null, trial, auto }: Case): Promise<string | null> {
  const over = { meeting_link_auto: auto, trial_lessons_platform: trial };
  const source = new GoogleSyncSource(
    fakeDb(lessonRow(pkg, mode)),
    readerOf(GoogleSyncAcademySettings, over),
  );
  return (await source.lesson('l-1'))?.lesson.link ?? null;
}

describe('GoogleSyncSource: the event link of a trial lesson', () => {
  it('a trial with the trial switch on and the academy switch off names our classroom', async () => {
    expect(await linkOf({ pkg: 'trial', trial: true, auto: false })).toMatch(CLASSROOM);
  });

  it('a trial with the trial switch off and the academy switch on keeps its Meet link', async () => {
    expect(await linkOf({ pkg: 'trial', trial: false, auto: true })).toBe(MEET);
  });

  it('a non-trial lesson or one with no rule ignores the trial switch', async () => {
    expect(await linkOf({ pkg: '8', trial: true, auto: false })).toBe(MEET);
    expect(await linkOf({ pkg: null, trial: true, auto: false })).toBe(MEET);
    expect(await linkOf({ pkg: '8', trial: false, auto: true })).toMatch(CLASSROOM);
  });

  it("the teacher's own mode wins over both switches", async () => {
    const stat = { pkg: 'trial', mode: 'static', trial: true, auto: true };
    expect(await linkOf(stat)).toBe(MEET);
    const platform = { pkg: 'trial', mode: 'platform', trial: false, auto: false };
    expect(await linkOf(platform)).toMatch(CLASSROOM);
  });
});
