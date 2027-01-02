import { linkRowOf } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { firstOrigin } from '@/common/http/public-origin';
import { classroomUrl, teacherReportUrl } from './reminders.links';
import { ownJoin } from './teacher-lesson.crm';

// docs/72 Part 6: the plain-text links of the teacher's reminders, on the production origins,
// against the links table.
const ORIGIN = firstOrigin('https://app.ayatalbayan.com,https://family.ayatalbayan.com');
const SHARED = { audience: 'shared', app: null, claimed: false };

describe('reminder links against the links table', () => {
  it('our classroom in a teacher’s message is the /join/ link the staff app claims', () => {
    const lesson = { id: 'l1', meeting_link: classroomUrl(ORIGIN, 'l1') };
    const signed = {
      ...{ join: 't.s', joinUrl: 'https://api.ayatalbayan.com/join/p.s', meet: 'm.s' },
      report: { suffix: 'l1', url: teacherReportUrl(ORIGIN, 'l1') },
    };
    const claimed = { audience: 'staff', app: 'staff', claimed: true, prefix: '/join/' };
    expect(linkRowOf(ownJoin(lesson, ORIGIN, signed))).toMatchObject(claimed);
  });

  it("the lesson's classroom page is the shared /classroom/", () => {
    expect(linkRowOf(classroomUrl(ORIGIN, 'l1'))).toMatchObject({
      ...SHARED,
      prefix: '/classroom/',
    });
  });

  it("the teacher's report form is the shared /teacher/, not the claimed /teacher-report/", () => {
    expect(linkRowOf(teacherReportUrl(ORIGIN, 'l1'))).toMatchObject({
      ...SHARED,
      prefix: '/teacher/',
    });
  });

  it('matches no row without an origin', () => {
    expect(linkRowOf(classroomUrl('', 'l1'))).toBeNull();
  });
});
