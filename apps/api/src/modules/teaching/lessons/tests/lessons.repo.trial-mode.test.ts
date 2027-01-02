import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { readerOf } from '@/common/settings/settings.fakes';
import { LessonsRepo } from '@/modules/teaching/lessons/lessons.repo';
import { LessonsSettings } from '@/modules/teaching/lessons/lessons.settings';

// A trial's confirmation follows settings.trial_lessons_platform (meetingLinkAuto with its pkg).
const TRIAL_ON = { trial_lessons_platform: true, meeting_link_auto: false };
const TRIAL_OFF = { trial_lessons_platform: false, meeting_link_auto: true };
const auto = (opts: { pkg?: string | null; mode?: string | null }, switches: typeof TRIAL_ON) => {
  const { db } = fakeDb({ teachers: [{ data: { meeting_mode: opts.mode ?? null } }] });
  const repo = new LessonsRepo(db, readerOf(LessonsSettings, switches));
  return repo.meetingLinkAuto({ teacherId: 't1', pkg: opts.pkg });
};

describe('LessonsRepo.meetingLinkAuto of a trial lesson', () => {
  it('trial switch on, academy off, no teacher mode: our classroom', async () => {
    expect(await auto({ pkg: 'trial' }, TRIAL_ON)).toBe(true);
  });

  it('trial switch off, academy on: the fixed link', async () => {
    expect(await auto({ pkg: 'trial' }, TRIAL_OFF)).toBe(false);
  });

  it('a non-trial or unknown package follows meeting_link_auto', async () => {
    expect(await auto({ pkg: 'p8' }, TRIAL_ON)).toBe(false);
    expect(await auto({}, TRIAL_OFF)).toBe(true);
  });

  it("the teacher's explicit mode wins over both switches", async () => {
    expect(await auto({ pkg: 'trial', mode: 'static' }, TRIAL_ON)).toBe(false);
    expect(await auto({ pkg: 'trial', mode: 'platform' }, TRIAL_OFF)).toBe(true);
  });

  it('academy() answers both switches from one settings read', async () => {
    const repo = new LessonsRepo(fakeDb({}).db, readerOf(LessonsSettings, TRIAL_OFF));
    expect(await repo.academy()).toEqual(TRIAL_OFF);
  });
});
