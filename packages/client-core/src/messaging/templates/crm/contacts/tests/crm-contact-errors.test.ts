import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../../core/http/api-error';
import { crmContactGone } from '../crm-contact-errors';

describe('crmContactGone: only a 404 means the contact is gone', () => {
  it('a 404 is gone', () => {
    expect(crmContactGone(new ApiError(404, { code: 'contact_not_found' }))).toBe(true);
  });

  it.each([
    ['a server error', new ApiError(500)],
    ['no answer', new TypeError('Failed to fetch')],
    ['nothing', null],
  ])('%s is not «not found»', (_name, error) => {
    expect(crmContactGone(error)).toBe(false);
  });
});
