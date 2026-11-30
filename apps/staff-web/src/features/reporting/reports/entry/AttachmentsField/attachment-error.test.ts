import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { reportErrorText } from '@/features/reporting/reports/api';
import { attachmentError, refusal } from './attachment-error';

describe('attachmentError', () => {
  it('names the reason a file was refused before upload', () => {
    expect(attachmentError('attachment_type', null)).toBe(t.reports.error.attachment_type);
  });

  it('prefers the local refusal over a failed request', () => {
    const failure = new Error('network');
    expect(attachmentError('attachment_too_large', failure)).toBe(
      t.reports.error.attachment_too_large,
    );
  });

  it('shows nothing for an unknown local reason', () => {
    expect(attachmentError('not_a_reason', null)).toBeNull();
  });

  it('words a failed upload or removal', () => {
    const failure = new Error('network');
    expect(attachmentError(null, failure)).toBe(reportErrorText(failure));
  });

  it('shows nothing when all went well', () => {
    expect(attachmentError(null, null)).toBeNull();
  });
});

describe('refusal', () => {
  it('lets an allowed file within the limit go', () => {
    expect(refusal({ type: 'application/pdf', size: 1024 })).toBeNull();
  });

  it('refuses a file type the report does not take', () => {
    expect(refusal({ type: 'application/zip', size: 1024 })).toBe('attachment_type');
  });

  it('refuses a file over the size limit', () => {
    expect(refusal({ type: 'application/pdf', size: 1024 ** 4 })).toBe('attachment_too_large');
  });
});
