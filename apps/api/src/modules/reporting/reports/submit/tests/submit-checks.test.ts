import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { lessonRow } from '@/modules/reporting/reports/tests/reports.fakes';
import { followUpNames, submitAttendance } from '@/modules/reporting/reports/submit/submit-checks';

describe('submitAttendance', () => {
  it('returns the attendance when the form or the report has a program', () => {
    expect(submitAttendance({ attendance: 'on_time', program: 'quran' }, null)).toBe('on_time');
    expect(submitAttendance({ attendance: 'absent', program: undefined }, 'quran')).toBe('absent');
  });

  it('rejects a form without attendance before checking the program', () => {
    const run = () => submitAttendance({ attendance: null, program: undefined }, null);
    expect(run).toThrow(BadRequestException);
    expect(run).toThrow('missing_attendance');
  });

  it('rejects a form without a program when the report has none', () => {
    const run = () => submitAttendance({ attendance: 'on_time', program: undefined }, null);
    expect(run).toThrow('missing_program');
  });
});

describe('followUpNames', () => {
  it('names the student and the teacher of the lesson', () => {
    const lesson = lessonRow();
    const names = followUpNames(lesson, lesson.lesson_students[0] ?? null);
    expect(names).toEqual({ student: 'سهيلة', teacher: 'أبرار' });
  });

  it('falls back to empty names when the lesson lost them', () => {
    expect(followUpNames(lessonRow({ teacher: null }), null)).toEqual({ student: '', teacher: '' });
  });
});
