import ar from '@ab/shared/i18n/ar.json' with { type: 'json' };
import en from '@ab/shared/i18n/en.json' with { type: 'json' };
import { describe, expect, it } from 'vitest';
import { sendErrorReason } from './send-error';

const errors = {
  '131042': 'billing',
  network: 'offline',
  unknown: 'Something went wrong ({code})',
};

describe('sendErrorReason (R-MSG-05)', () => {
  it('a known code: its line', () => {
    expect(sendErrorReason('131042', errors)).toBe('billing');
    expect(sendErrorReason('network', errors)).toBe('offline');
  });

  it('an unknown code carries the code; «unknown» itself never shows the literal {code}', () => {
    expect(sendErrorReason('http_500', errors)).toBe('Something went wrong (http_500)');
    expect(sendErrorReason('unknown', errors)).toBe('Something went wrong (unknown)');
    expect(sendErrorReason('unknown', errors)).not.toContain('{code}');
  });

  it('no code: a dash', () => {
    expect(sendErrorReason(null, errors)).toBe('Something went wrong (—)');
    expect(sendErrorReason(undefined, errors)).toBe('Something went wrong (—)');
    expect(sendErrorReason('', errors)).toBe('Something went wrong (—)');
  });

  it('a row its job dropped before it went has its own words in both languages', () => {
    for (const words of [ar.messages.errors, en.messages.errors]) {
      const reason = sendErrorReason('dropped', words);
      expect(reason).toBe(words.dropped);
      expect(reason).not.toBe(sendErrorReason('stale', words));
    }
  });
});
