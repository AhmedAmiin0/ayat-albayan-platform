import { describe, expect, it } from 'vitest';
import {
  gradesRequired,
  isGradeMissing,
  isTextMissing,
} from '@/features/reporting/reports/entry/entry-rules';

describe('gradesRequired', () => {
  it('requires grades while attendance is open or the student attended', () => {
    expect(gradesRequired(null)).toBe(true);
    expect(gradesRequired('on_time')).toBe(true);
    expect(gradesRequired('late')).toBe(true);
  });

  it('drops them for an absent or excused student', () => {
    expect(gradesRequired('excused')).toBe(false);
    expect(gradesRequired('absent')).toBe(false);
  });
});

describe('isGradeMissing', () => {
  it('flags an empty required grade after a missing-grades refusal', () => {
    expect(isGradeMissing(true, 'missing_grades', null)).toBe(true);
  });

  it('leaves a picked, optional or not yet refused grade alone', () => {
    expect(isGradeMissing(true, 'missing_grades', 'good')).toBe(false);
    expect(isGradeMissing(false, 'missing_grades', null)).toBe(false);
    expect(isGradeMissing(true, null, null)).toBe(false);
  });
});

describe('isTextMissing', () => {
  it('flags a blank required text after a missing-text refusal', () => {
    expect(isTextMissing(true, 'missing_text', '   ')).toBe(true);
  });

  it('leaves a filled, optional or not yet refused text alone', () => {
    expect(isTextMissing(true, 'missing_text', 'سورة')).toBe(false);
    expect(isTextMissing(false, 'missing_text', '')).toBe(false);
    expect(isTextMissing(true, 'missing_grades', '')).toBe(false);
  });
});
