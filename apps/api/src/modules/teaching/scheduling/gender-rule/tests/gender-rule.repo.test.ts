import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { GenderRuleRepo } from '@/modules/teaching/scheduling/gender-rule/gender-rule.repo';

const RPC = 'rpc:enqueue_domain_event';

describe('GenderRuleRepo.changed', () => {
  it('sends the event with the person only: who hears it reads the rule itself', async () => {
    const { db, argsOf } = fakeDb({ [RPC]: [{ data: 'e1' }] });
    await new GenderRuleRepo(db).changed('boss');
    const event = { p_kind: 'gender_rule.changed', p_payload: { by_id: 'boss' } };
    expect(argsOf(RPC, 'rpc')).toEqual([event]);
  });

  it('a failed write is an error, never silence', async () => {
    const { db } = fakeDb({ [RPC]: [{ error: { message: 'down' } }] });
    await expect(new GenderRuleRepo(db).changed('boss')).rejects.toThrow();
  });
});
