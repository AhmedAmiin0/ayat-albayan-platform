import { ApiError } from '@ab/web-kit/lib/http/api';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ringRefusalText } from '@ab/web-kit/components/lesson-call';

const refused = (status: number, code: string) => new ApiError(status, { code, message: code });

describe('a refused ring in words', () => {
  it.each([
    [403, 'call_disabled'],
    [403, 'call_window_closed'],
    [403, 'already_in_room'],
    [409, 'daily_limit'],
  ] as const)('%i %s has its own line', (status, code) => {
    expect(ringRefusalText(refused(status, code))).toBe(t.lessonCall.refusal[code]);
  });

  it('any other failure offers a retry', () => {
    expect(ringRefusalText(refused(500, 'boom'))).toBe(t.lessonCall.web.failed);
    expect(ringRefusalText(new Error('offline'))).toBe(t.lessonCall.web.failed);
  });

  it('no error, no line', () => {
    expect(ringRefusalText(null)).toBeNull();
  });
});
