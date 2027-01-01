import { describe, expect, it, vi } from 'vitest';
import { signInWorld } from '@/modules/people/sign-in/sign-in.world';
import type { CodeTarget } from './code-issuer';

// The short-link gate sends codes to a number its visitor types: those codes are counted apart,
// so they never spend, lock or pause the sign-in codes of that number.
const PHONE = '+966500000001';
const SIGN_IN: CodeTarget = { purpose: 'sign_in', subject: { kind: 'guardian', id: 'g-1' }, phone: PHONE };
const GATE: CodeTarget = { purpose: 'short_link', subject: { kind: 'short_link', id: 's-1' }, phone: PHONE };
const ACCOUNT = ['sign_in', 'reset_password', 'set_password', 'report_view'];

describe('CodeIssuer: gate codes and sign-in codes are counted apart', () => {
  it('gate codes past their own limit never spend the sign-in codes of that number', async () => {
    const w = signInWorld();
    for (let i = 0; i < 4; i += 1) await w.kit.issue(GATE);
    expect(await w.kit.issue(GATE)).toBe(false);
    expect(await w.kit.issue(SIGN_IN)).toBe(true);
  });

  it('wrong gate codes never lock the sign-in of that number', async () => {
    const w = signInWorld();
    for (let i = 0; i < 3; i += 1) {
      await w.kit.issue(GATE);
      for (let t = 0; t < 5; t += 1) {
        await w.kit.check({ subject: GATE.subject, purposes: ['short_link'], code: 'xxxxxx' });
      }
    }
    expect(await w.kit.issue(SIGN_IN)).toBe(true);
    const code = w.send.sent.at(-1)?.code ?? '';
    expect(await w.kit.check({ subject: SIGN_IN.subject, purposes: ['sign_in'], code })).toBe(true);
  });

  it('the site-wide breaker of each counts its own wrong codes', async () => {
    const w = signInWorld();
    const failed = vi.spyOn(w.codes, 'failedLastHour');
    await w.kit.issue(SIGN_IN);
    await w.kit.issue(GATE);
    expect(failed.mock.calls.map(([, purposes]) => purposes)).toEqual([ACCOUNT, ['short_link']]);
  });
});
