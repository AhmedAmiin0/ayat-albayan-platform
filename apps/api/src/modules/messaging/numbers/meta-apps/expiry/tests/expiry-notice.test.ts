import { describe, expect, it } from 'vitest';
import { expiryNotice } from '@/modules/messaging/numbers/meta-apps/expiry/expiry-notice';
import type { TokenTarget } from '@/modules/messaging/numbers/meta-apps/expiry/expiry.types';

const at = { days: 3, expiresAt: '2026-12-18T08:00:00Z' } as const;
const target = (over: Partial<TokenTarget>): TokenTarget => ({
  target: 'app:1',
  kind: 'app',
  name: 'Academy app',
  version: 'v23.0',
  token: 'token-fake',
  ...over,
});
const reason = (over: Partial<TokenTarget>) => expiryNotice(target(over), at).vars.reason;

describe('expiryNotice: where to renew follows the token kind (docs/71 part 1)', () => {
  it('an app token is renewed in the Facebook settings', () => {
    expect(reason({})).toBe('ينتهي رمز الوصول «Academy app» خلال 3 أيام. جدّده من إعدادات فيسبوك.');
  });

  it("a number's own token is renewed in its settings under «الأرقام»", () => {
    expect(reason({ target: 'number:1', kind: 'number', name: 'رقم الإشعارات' })).toBe(
      'ينتهي رمز الوصول «رقم الإشعارات» خلال 3 أيام. جدّده من إعدادات الرقم في «الأرقام».',
    );
  });

  it('the integration token is renewed in the integration settings', () => {
    const kind = { target: 'integration:WA_ACCESS_TOKEN', kind: 'integration' } as const;
    expect(reason({ ...kind, name: 'تكامل واتساب' })).toBe(
      'ينتهي رمز الوصول «تكامل واتساب» خلال 3 أيام. جدّده من إعدادات التكامل في «التكاملات».',
    );
  });

  it('a label with replacement patterns is written as it is', () => {
    expect(reason({ name: "a $& b $1 c $' d" })).toBe(
      "ينتهي رمز الوصول «a $& b $1 c $' d» خلال 3 أيام. جدّده من إعدادات فيسبوك.",
    );
  });

  it('the subject is the dedup key of the token, step and expiry day', () => {
    expect(expiryNotice(target({}), at).subject).toBe('meta_token_expiry:app:1:2026-12-18:3');
  });
});
