import { expect, test } from '@playwright/test';
import { dbError, errorMessage } from '../../support/core/db-error';
import { rolledBack, type Tx } from '../../support/core/rls';
import { held, itemOf, PROBE } from '../../support/platform/work-items';

// What the queue refuses instead of guessing (migration work_items): a claim or an end that says
// too little, and a row of the wrong shape, whoever writes it.

const CLAIM = { lane: 'e2e', kinds: [PROBE], at_once: 1, take: 1, hold_ms: 60_000 };
const SHAPE = 'work_items_shape_check';
const CODE = 'work_items_code_check';
const STATE = 'work_items_state_check';
const ENDED = '2026-12-24T12:00:00Z';
const TOKEN = '5a1e2b3c-4d5e-4f60-8a71-b2c3d4e5f607';

const ROW = {
  kind: PROBE,
  subject: 'a',
  key: 'a:1',
  payload: {},
  state: 'open',
  code: null,
  ended_at: null,
  token: null,
};

/** The constraint that refuses the row, or «accepted». */
const refusedBy = (tx: Tx, row: Record<keyof typeof ROW, unknown>) =>
  tx
    .savepoint(
      (sp) => sp`insert into public.work_items
        (kind, subject, key, payload, state, code, ended_at, token)
        select * from jsonb_to_record(${JSON.stringify(row)}::text::jsonb) as r(kind text,
          subject text, key text, payload jsonb, state text, code text, ended_at timestamptz,
          token uuid)`,
    )
    .then(
      () => 'accepted',
      (e: unknown) => dbError(e).constraint_name,
    );

test.describe('work items: what is refused (SQL)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  for (const wrong of [{ lane: null }, { at_once: null }, { hold_ms: null }, { hold_ms: 0 }]) {
    test(`a claim with ${JSON.stringify(wrong)}`, async () => {
      await rolledBack(async (tx) => {
        const p = tx.json({ ...CLAIM, ...wrong });
        await expect(tx`select * from public.claim_work(${p})`).rejects.toThrow('bad arguments');
      });
    });
  }

  for (const end of [{ state: 'gone' }, { code: 'busy' }]) {
    test(`an end that says ${JSON.stringify(end)}: the item stays in hand`, async () => {
      await rolledBack(async (tx) => {
        const { id, token } = await held(tx);
        const said = await tx
          .savepoint((sp) => sp`select public.finish_work(${id}, ${token}::uuid, ${sp.json(end)})`)
          .then(() => 'accepted', errorMessage);
        expect(said).toBe('finish_work: bad state');
        expect(await itemOf(tx, 'a:1')).toMatchObject({ state: 'open', token });
      });
    });
  }

  for (const [what, wrong, constraint] of [
    ['nothing wrong', {}, 'accepted'],
    ['a kind without its dot', { kind: 'probe' }, SHAPE],
    ['an empty subject', { subject: '' }, SHAPE],
    ['a payload that is a list', { payload: [1] }, SHAPE],
    ['a payload over 4096 bytes', { payload: { text: 'x'.repeat(4096) } }, SHAPE],
    ['a code that is not one plain word', { code: 'Not found' }, CODE],
    ['an end without its time', { state: 'done' }, STATE],
    ['a time of its end while it is open', { ended_at: ENDED }, STATE],
    ['a token after its end', { state: 'done', ended_at: ENDED, token: TOKEN }, STATE],
  ] as const) {
    test(`a row with ${what}: ${constraint}`, async () => {
      await rolledBack(async (tx) => {
        expect(await refusedBy(tx, { ...ROW, ...wrong })).toBe(constraint);
      });
    });
  }
});
