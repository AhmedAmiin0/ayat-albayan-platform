import type { AcademyMeetingSwitches } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { readerOf } from '@/common/settings/settings.fakes';
import { ClassroomRepo } from '@/modules/teaching/classroom/classroom.repo';
import { ClassroomSettings } from '@/modules/teaching/classroom/classroom.settings';

// A trial lesson follows settings.trial_lessons_platform; every other lesson meeting_link_auto.
const MEET = 'https://meet.google.com/abc-defg-hij';
const TRIAL_ON: AcademyMeetingSwitches = { trial_lessons_platform: true, meeting_link_auto: false };
const TRIAL_OFF: AcademyMeetingSwitches = {
  trial_lessons_platform: false,
  meeting_link_auto: true,
};

function onMeet(
  row: { pkg: string | null; mode: string | null },
  switches: AcademyMeetingSwitches,
) {
  const rule = row.pkg === null ? null : { package: row.pkg };
  const data = { meeting_link: MEET, rule, teacher: { meeting_mode: row.mode } };
  const f = fakeDb({ lessons: [{ data }] });
  const repo = new ClassroomRepo(f.db, readerOf(ClassroomSettings, switches));
  return { on: repo.onMeet('l1'), argsOf: f.argsOf };
}

describe('ClassroomRepo.onMeet of a trial lesson', () => {
  it('trial switch on, academy off, no teacher mode: our classroom, not Meet', async () => {
    expect(await onMeet({ pkg: 'trial', mode: null }, TRIAL_ON).on).toBe(false);
  });

  it('trial switch off, academy on: the trial is held on Meet', async () => {
    expect(await onMeet({ pkg: 'trial', mode: null }, TRIAL_OFF).on).toBe(true);
  });

  it('a non-trial lesson ignores the trial switch and follows meeting_link_auto', async () => {
    expect(await onMeet({ pkg: 'p8', mode: null }, TRIAL_ON).on).toBe(true);
    expect(await onMeet({ pkg: null, mode: null }, TRIAL_OFF).on).toBe(false);
  });

  it("the teacher's explicit mode wins over both switches", async () => {
    expect(await onMeet({ pkg: 'trial', mode: 'static' }, TRIAL_ON).on).toBe(true);
    expect(await onMeet({ pkg: 'trial', mode: 'platform' }, TRIAL_OFF).on).toBe(false);
  });

  it("reads the lesson's rule package in the same query", async () => {
    const { on, argsOf } = onMeet({ pkg: 'trial', mode: null }, TRIAL_ON);
    await on;
    expect(String(argsOf('lessons', 'select')?.[0])).toContain(
      'rule:schedule_rules!lessons_rule_id_fkey(package)',
    );
  });
});
