import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../core/http';
import { sharedCourseText, sharedTieText } from '.';

const AT = '2027-02-01T14:00:00.000Z';
const texts = {
  words: { named: '{student}: open {when}, take {student} off', paused: 'resume, then {student}' },
  when: (at: string) => `<${at}>`,
};
const refused = (body: object) => new ApiError(409, { code: 'course_unattributed', ...body });

describe('the refusal of a course another student shares (R-SCH-14)', () => {
  it('names the student and the lesson to open', () => {
    const text = sharedCourseText(refused({ student: 'ليان', startsAt: AT }), texts);
    expect(text).toBe(`ليان: open <${AT}>, take ليان off`);
  });

  it('a paused course has no lesson to open: resume it first', () => {
    expect(sharedTieText({ student: 'ليان', startsAt: null }, texts)).toBe('resume, then ليان');
  });

  it('a refusal without a name, another code or no answer is left to the table of codes', () => {
    expect(sharedCourseText(refused({}), texts)).toBeNull();
    expect(sharedCourseText(refused({ student: '', startsAt: AT }), texts)).toBeNull();
    const other = new ApiError(409, { code: 'conflict', student: 'ليان', startsAt: AT });
    expect(sharedCourseText(other, texts)).toBeNull();
    expect(sharedCourseText(new Error('offline'), texts)).toBeNull();
  });
});
