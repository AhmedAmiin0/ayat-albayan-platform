import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../core/http/api-error';
import { retryRefusalText } from '../retry-refusal-text';

const texts = {
  common: { error: 'error' },
  messages: {
    errors: { expired: 'expired text', auto_off: 'auto off text' },
    retryRefusal: {
      stale: 'stale text',
      uncertain_checking: 'checking text',
      broadcast_row: 'campaign text',
    },
  },
};
const refused = (code: string) => new ApiError(409, { code, message: code });

describe('retryRefusalText: the words of a refused retry', () => {
  it.each([
    ['expired', 'expired text'],
    ['stale', 'stale text'],
    ['uncertain_checking', 'checking text'],
    ['auto_off', 'auto off text'],
    ['not_retryable', 'error'],
    ['broadcast_row', 'campaign text'],
  ])('%s → its text', (code, text) => {
    expect(retryRefusalText(refused(code), texts)).toBe(text);
  });

  it('any other failure (network, another code): the generic error', () => {
    expect(retryRefusalText(new Error('offline'), texts)).toBe('error');
    expect(retryRefusalText(refused('not_found'), texts)).toBe('error');
  });
});
