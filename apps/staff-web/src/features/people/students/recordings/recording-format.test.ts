import { describe, expect, it } from 'vitest';
import { durationText, forbiddenList, shownPage, sizeText } from './recording-format';
import { ApiError, t } from '@ab/web-kit';

describe('durationText', () => {
  it('minutes:seconds under an hour, h:mm:ss over, Western digits', () => {
    expect(durationText(750)).toBe('12:30');
    expect(durationText(3725)).toBe('1:02:05');
    expect(durationText(0)).toBe('0:00');
  });

  it('unknown is a dash', () => {
    expect(durationText(null)).toBe(t.studentRecordings.unknown);
  });
});

describe('sizeText', () => {
  it('whole megabytes below a gigabyte (at least 1), one decimal above', () => {
    expect(sizeText(52_428_800)).toBe(t.studentRecordings.sizeMb.replace('{n}', '50'));
    expect(sizeText(10)).toBe(t.studentRecordings.sizeMb.replace('{n}', '1'));
    expect(sizeText(1_288_490_189)).toBe(t.studentRecordings.sizeGb.replace('{n}', '1.2'));
  });

  it('unknown is a dash', () => {
    expect(sizeText(null)).toBe(t.studentRecordings.unknown);
  });
});

describe('forbiddenList', () => {
  it('only a failed list with a 403 hides the section', () => {
    expect(forbiddenList({ isError: true, error: new ApiError(403) })).toBe(true);
    expect(forbiddenList({ isError: true, error: new ApiError(500) })).toBe(false);
    expect(forbiddenList({ isError: true, error: new Error('x') })).toBe(false);
    expect(forbiddenList({ isError: false, error: null })).toBe(false);
  });
});

describe('shownPage', () => {
  it('a page with recordings, else null', () => {
    const page = { total: 2 };
    expect(shownPage(page)).toBe(page);
    expect(shownPage({ total: 0 })).toBeNull();
    expect(shownPage(undefined)).toBeNull();
  });
});
