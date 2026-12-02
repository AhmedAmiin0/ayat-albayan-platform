import { AFTER_FIELDS, REPORT_RUBRICS, valuesOf, type TextKey } from '@ab/shared';
import { FULL_GRADES, reportView } from '@/teacher/report/testing/fixtures';
import { firstInvalidQuestion } from './first-invalid';

const blank = valuesOf(reportView());
const all = () => true;

describe('firstInvalidQuestion', () => {
  it('points at attendance when it is missing', () => {
    expect(firstInvalidQuestion('missing_attendance', blank, all)).toBe('attendance');
  });

  it('points at the first blank rubric, else the overall grade', () => {
    expect(firstInvalidQuestion('missing_grades', blank, all)).toBe(REPORT_RUBRICS[0]);
    const graded = valuesOf(reportView({ grades: { ...FULL_GRADES } }));
    expect(firstInvalidQuestion('missing_grades', graded, all)).toBe('overall');
  });

  it('points at the first required text left blank, skipping optional ones', () => {
    const homework = (k: TextKey) => k === 'homework';
    expect(AFTER_FIELDS).toContain('homework');
    expect(firstInvalidQuestion('missing_text', blank, homework)).toBe('homework');
    const done = { ...blank, homework: 'x' };
    expect(firstInvalidQuestion('missing_text', done, homework)).toBeNull();
  });

  it('points nowhere for no problem or one no question owns', () => {
    expect(firstInvalidQuestion(null, blank, all)).toBeNull();
    expect(firstInvalidQuestion('missing_program', blank, all)).toBeNull();
  });
});
