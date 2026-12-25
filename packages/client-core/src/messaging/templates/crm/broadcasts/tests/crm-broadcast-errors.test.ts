import ar from '@ab/shared/i18n/ar.json' with { type: 'json' };
import en from '@ab/shared/i18n/en.json' with { type: 'json' };
import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../../core/http/api-error';
import { broadcastErrorText, estimateChangedOf } from '..';

const refused = (status: number, code: string, extra: object = {}) =>
  new ApiError(status, { code, message: code, ...extra });

describe('the words of a refused campaign write', () => {
  it.each([
    'not_draft',
    'stale',
    'state_changed',
    'empty_audience',
    'template_not_ready',
    'sender_busy',
    'no_phone',
    'test_too_soon',
    'needs_inbox_read',
    'no_tag_right',
    'view_not_usable',
  ])('%s has its own words in both languages', (code) => {
    for (const lang of [ar, en]) {
      const words = lang.crm.campaigns;
      const text = broadcastErrorText(refused(409, code), words);
      expect(text).toBe(words.errors[code as keyof typeof words.errors]);
    }
  });

  it('estimate_changed says the new count and the old one', () => {
    const words = ar.crm.campaigns;
    const error = refused(409, 'estimate_changed', { total: 7, left_out: {} });
    expect(broadcastErrorText(error, words, { seen: 5 })).toBe(
      'تغيّر العدد قبل قليل: 7 بدل 5. راجع ثم أكّد.',
    );
    expect(estimateChangedOf(error)).toEqual({ total: 7, left_out: {} });
    expect(estimateChangedOf(refused(409, 'stale'))).toBeNull();
  });

  it('anything else is the load error, never a raw code', () => {
    expect(broadcastErrorText(new Error('offline'), ar.crm.campaigns)).toBe(
      ar.crm.campaigns.errors.load,
    );
  });
});
