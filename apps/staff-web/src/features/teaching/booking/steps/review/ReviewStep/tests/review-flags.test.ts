import { describe, expect, it } from 'vitest';
import {
  refusalOf,
  reviewBlocks,
  seriesBlocked,
} from '@/features/teaching/booking/steps/review/ReviewStep/review-flags';

const NONE = { isError: false, conflicts: false, duplicates: false, course: false, blocked: false };

describe('refusalOf', () => {
  it('sends a past first lesson back to the slots', () => {
    expect(refusalOf('date_in_past')).toEqual({ past: true, backToInvoice: false });
  });

  it('sends every invoice refusal back to the invoice step', () => {
    expect(refusalOf('invoice_required').backToInvoice).toBe(true);
    expect(refusalOf('media_expired').backToInvoice).toBe(true);
  });

  it('sends nothing back for another error or none', () => {
    expect(refusalOf('conflict')).toEqual({ past: false, backToInvoice: false });
    expect(refusalOf(null)).toEqual({ past: false, backToInvoice: false });
  });
});

describe('seriesBlocked', () => {
  const clean = { isError: false, data: { conflicts: [] } };

  it('never blocks a booking that is not a course', () => {
    expect(seriesBlocked(false, { isError: true, data: undefined }, false)).toBe(false);
  });

  it('blocks a course whose check failed or found clashes', () => {
    expect(seriesBlocked(true, { isError: true, data: undefined }, false)).toBe(true);
    expect(seriesBlocked(true, clean, false)).toBe(true);
  });

  it('lets a clean or still loading course through', () => {
    expect(seriesBlocked(true, clean, true)).toBe(false);
    expect(seriesBlocked(true, { isError: false, data: undefined }, false)).toBe(false);
  });
});

describe('reviewBlocks', () => {
  it('shows only the submit before any try', () => {
    expect(reviewBlocks(NONE)).toEqual({
      showError: false,
      showCourseCheck: false,
      showSubmit: true,
    });
  });

  it('hides the error and submit behind a duplicate notice', () => {
    const at = { ...NONE, isError: true, duplicates: true };
    expect(reviewBlocks(at)).toMatchObject({ showError: false, showSubmit: false });
  });

  it('shows the course check unless conflicts are listed', () => {
    expect(reviewBlocks({ ...NONE, course: true }).showCourseCheck).toBe(true);
    expect(reviewBlocks({ ...NONE, course: true, conflicts: true }).showCourseCheck).toBe(false);
  });

  it('hides the submit while the series is blocked', () => {
    expect(reviewBlocks({ ...NONE, blocked: true }).showSubmit).toBe(false);
  });
});
