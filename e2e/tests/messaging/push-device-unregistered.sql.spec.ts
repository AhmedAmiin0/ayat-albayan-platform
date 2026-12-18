import { expect, test } from '@playwright/test';
import { rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';

// Migration 20261221000200: a binding FCM reported DeviceNotRegistered stays muted
// (unregistered_at) until a claim shows a new device. One transaction each, so now() is fixed: the
// binding is marked and backdated first, and «renewed» means created_at = now().

const T = 'ExponentPushToken[e2e-unregistered]';
const KEY = '1'.repeat(64);
const FP1 = 'a'.repeat(64);
const FP2 = 'b'.repeat(64);

interface Device {
  user: string;
  own: string;
}
interface Claim {
  session?: string;
  presented?: string | null;
  fp?: string | null;
}

async function session(tx: Tx, user: string): Promise<string> {
  const [s] = await tx<{ id: string }[]>`insert into auth.sessions (id, user_id, created_at, updated_at)
    values (gen_random_uuid(), ${user}, now(), now()) returning id`;
  if (!s) throw new Error('session not written');
  return s.id;
}

/** The teacher's phone, bound with KEY (the old 4-argument call): presenting KEY proves it. */
async function device(tx: Tx): Promise<Device> {
  const user = await userId(tx, USERS.teacher.email);
  const own = await session(tx, user);
  await tx`select public.claim_push_device(${T}, ${user}, ${own}, ${KEY})`;
  return { user, own };
}

/** As a receipt leaves it: marked `age` ago on a binding older still, fingerprint `fp`. */
const mark = (tx: Tx, age: string | null, fp: string | null) =>
  tx`update public.push_device_sessions set unregistered_at = now() - ${age}::interval,
    created_at = now() - interval '3 days', device_fp = ${fp}
  where token = ${T}`;

async function claim(tx: Tx, d: Device, { session: s = d.own, presented = KEY, fp = null }: Claim) {
  const [r] = await tx<{ r: string }[]>`select public.claim_push_device(${T}, ${d.user}, ${s},
    ${'2'.repeat(64)}, ${presented}, ${fp}) r`;
  return r?.r;
}

const state = async (tx: Tx) =>
  (await tx<{ muted: boolean; renewed: boolean; fp: string | null }[]>`select
    unregistered_at is not null muted, created_at = now() renewed, device_fp fp
    from public.push_device_sessions where token = ${T}`)[0];

interface Cell {
  name: string;
  age: string;
  stored: string | null;
  claim: Claim & { newSession?: true };
  answer: 'bound' | 'proven';
  fresh: boolean;
  fp: string;
}

const CELLS: Cell[] = [
  { name: 'no device key', age: '1 hour', stored: FP1, claim: { presented: null, fp: FP1 },
    answer: 'bound', fresh: true, fp: FP1 },
  { name: 'a wrong device key', age: '1 hour', stored: FP1, claim: { presented: FP2, fp: FP1 },
    answer: 'bound', fresh: true, fp: FP1 },
  { name: 'another session of the same person', age: '1 hour', stored: FP1,
    claim: { newSession: true, fp: FP1 }, answer: 'proven', fresh: true, fp: FP1 },
  { name: 'a fingerprint where none was stored', age: '1 hour', stored: null, claim: { fp: FP1 },
    answer: 'proven', fresh: true, fp: FP1 },
  { name: 'a different fingerprint', age: '1 hour', stored: FP1, claim: { fp: FP2 },
    answer: 'proven', fresh: true, fp: FP2 },
  { name: 'the same fingerprint, 36 h on', age: '36 hours', stored: FP1, claim: { fp: FP1 },
    answer: 'proven', fresh: false, fp: FP1 },
  { name: 'no fingerprint (an older app), marked 1 h ago', age: '1 hour', stored: FP1, claim: {},
    answer: 'proven', fresh: false, fp: FP1 },
  { name: 'no fingerprint (an older app), marked 25 h ago', age: '25 hours', stored: FP1, claim: {},
    answer: 'proven', fresh: true, fp: FP1 },
];

test.describe('claim_push_device: the DeviceNotRegistered mark (migration 20261221000200)', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'desktop', 'database only: one run'));

  for (const cell of CELLS) {
    test(`${cell.name}: ${cell.fresh ? 'fresh, the mark cleared' : 'still muted'}`, async () => {
      await rolledBack(async (tx) => {
        const d = await device(tx);
        await mark(tx, cell.age, cell.stored);
        const own = cell.claim.newSession ? await session(tx, d.user) : d.own;
        expect(await claim(tx, d, { ...cell.claim, session: own })).toBe(cell.answer);
        expect(await state(tx)).toEqual({ muted: !cell.fresh, renewed: cell.fresh, fp: cell.fp });
      });
    });
  }

  test('never marked, the same device: created_at kept, a later receipt can mark it', async () => {
    await rolledBack(async (tx) => {
      const d = await device(tx);
      await mark(tx, null, FP1);
      expect(await claim(tx, d, { fp: FP1 })).toBe('proven');
      expect(await claim(tx, d, {})).toBe('proven');
      expect(await state(tx)).toEqual({ muted: false, renewed: false, fp: FP1 });
    });
  });

  test('a new token through the 6-argument claim: bound, its fingerprint stored', async () => {
    await rolledBack(async (tx) => {
      const user = await userId(tx, USERS.teacher.email);
      const d = { user, own: await session(tx, user) };
      expect(await claim(tx, d, { presented: null, fp: FP1 })).toBe('bound');
      expect(await state(tx)).toEqual({ muted: false, renewed: true, fp: FP1 });
    });
  });

  test('in_use (another person’s live device, no key) writes nothing of the mark', async () => {
    await rolledBack(async (tx) => {
      await device(tx);
      await mark(tx, '36 hours', FP1);
      const admin = { user: await userId(tx, USERS.admin.email), own: '' };
      const other = await session(tx, admin.user);
      expect(await claim(tx, admin, { session: other, presented: null, fp: FP2 })).toBe('in_use');
      expect(await state(tx)).toEqual({ muted: true, renewed: false, fp: FP1 });
    });
  });

  test('the old 5-argument function still answers; clients cannot call the new one', async () => {
    await rolledBack(async (tx) => {
      const d = await device(tx);
      const [r] = await tx<{ r: string }[]>`select
        public.claim_push_device(${T}, ${d.user}, ${d.own}, ${KEY}, ${KEY}) r`;
      expect(r?.r).toBe('proven');
      const [g] = await tx<{ ok: boolean }[]>`select has_function_privilege('authenticated',
        'public.claim_push_device(text, uuid, uuid, text, text, text)', 'execute') ok`;
      expect(g?.ok).toBe(false);
    });
  });
});
