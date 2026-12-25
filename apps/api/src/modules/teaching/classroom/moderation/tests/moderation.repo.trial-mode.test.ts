import { heldOnMeet, lessonAcademyDefault } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import type { AuditService } from '@/common/audit/audit.service';
import { fakeDb } from '@/common/db/testing/fake-db';
import { ModerationRepo } from '@/modules/teaching/classroom/moderation/moderation.repo';

// The room decides Meet from the rule package roomFlags returns (lessonAcademyDefault).
const LINK = 'https://meet.google.com/x';
const flagsOf = (rule: { package: string } | null) => {
  const row = { meeting_link: LINK, rule, teacher: { meeting_mode: null } };
  const { db } = fakeDb({ lessons: [{ data: row }] });
  return new ModerationRepo(db, {} as AuditService).roomFlags('L');
};
const TRIAL_ON = { trial_lessons_platform: true, meeting_link_auto: false };

describe('ModerationRepo.roomFlags carries the rule package', () => {
  it('a trial: pkg trial, and with the trial switch on it is not on Meet', async () => {
    const flags = await flagsOf({ package: 'trial' });
    expect(flags).toEqual({ trial: true, pkg: 'trial', mode: null, link: LINK });
    expect(heldOnMeet(flags.mode, flags.link, lessonAcademyDefault(flags.pkg, TRIAL_ON))).toBe(
      false,
    );
  });

  it('another package or no rule: the academy switch decides', async () => {
    const other = await flagsOf({ package: 'p8' });
    expect(other).toMatchObject({ trial: false, pkg: 'p8' });
    expect(heldOnMeet(other.mode, other.link, lessonAcademyDefault(other.pkg, TRIAL_ON))).toBe(
      true,
    );
    expect(await flagsOf(null)).toMatchObject({ trial: false, pkg: null });
  });
});
