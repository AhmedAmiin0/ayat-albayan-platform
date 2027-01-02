import { describe, expect, it } from 'vitest';
import { errorCode } from '@/common/http/errors';
import { PHONES } from '@/modules/people/sign-in/sign-in.fakes.accounts';
import { signInWorld } from '@/modules/people/sign-in/sign-in.world';

// The office may change the number of a family. Where the record of a family holds the login of
// somebody on file, a code to that number must not sign in as them (docs/83-hr.md §4).

const IP = '203.0.113.9';
const PASSWORD = 'New-pass-123';
const codeOf = (asked: Promise<unknown>) => asked.then(() => 'ok', errorCode);

function world(onFile: string[]) {
  const w = signInWorld({ onFile });
  for (const rec of [...w.subjects.guardians, ...w.subjects.students]) rec.profileId = 'p-teacher';
  return w;
}

async function byFamilyCode(w: ReturnType<typeof world>) {
  await w.family.request({ phone: PHONES.guardian }, IP);
  await w.kit.idle();
  const code = w.send.lastTo(PHONES.guardian);
  return codeOf(w.family.verify({ phone: PHONES.guardian, code }, IP));
}

describe('the login of somebody on file on the record of a family', () => {
  it('is not opened by a code to the number of the family', async () => {
    const w = world(['p-teacher']);
    expect(await byFamilyCode(w)).toBe('account_disabled');
    expect(w.auth.links).toEqual([]);
  });

  it('gets no new password through the code of the student', async () => {
    const w = world(['p-teacher']);
    await w.passwords.forgot({ identifier: 'AB-1234' }, IP);
    await w.kit.idle();
    expect(w.send.sent).toEqual([]);
    const reset = { identifier: 'AB-1234', code: '123456', password: PASSWORD };
    expect(await codeOf(w.passwords.reset(reset, IP, 8))).toBe('invalid_code');
    expect(w.auth.users.find(({ id }) => id === 'p-teacher')?.password).toBe('Teacher-pass-1');
  });

  it('opens as before for a login that is not on file', async () => {
    const w = world([]);
    expect(await byFamilyCode(w)).toBe('ok');
    await w.passwords.forgot({ identifier: 'AB-1234' }, IP);
    await w.kit.idle();
    expect(w.send.sent).toHaveLength(2);
  });
});
