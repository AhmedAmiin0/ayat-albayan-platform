import { linkRowOf } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { firstOrigin } from '@/common/http/public-origin';
import { classroomUrl, teacherReportUrl } from './reminders.links';

// docs/72 Part 6: the plain-text links of the teacher's reminders, on the production origin, are
// browser-only rows of the links table (no app screen opens them yet).
const ORIGIN = firstOrigin('https://app.ayatalbayan.com,https://family.ayatalbayan.com');
const SHARED = { audience: 'shared', app: null, claimed: false };

describe('reminder links against the links table', () => {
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
