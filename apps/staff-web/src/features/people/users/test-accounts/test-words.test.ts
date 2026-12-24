import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';

const TRIAL_WORD = 'تجريبي';

describe('test-account words never read as the trial status (UX-R2-23)', () => {
  it('chip, switches and confirms say «اختبار», not «تجريبي»', () => {
    const words = Object.values(t.testAccounts);
    expect(words.filter((w) => w.includes(TRIAL_WORD))).toEqual([]);
    expect(t.testAccounts.chip).toBe('اختبار');
    expect(t.testAccounts.userSwitch).toBe('حساب اختبار');
    expect(t.testAccounts.studentSwitch).toBe('طالب اختبار');
  });

  it('the trial status keeps «تجريبي»', () => {
    expect(t.enums.studentStatus.trial).toContain(TRIAL_WORD);
  });
});
