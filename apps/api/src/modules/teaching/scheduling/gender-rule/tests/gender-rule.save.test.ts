import { describe, expect, it } from 'vitest';
import {
  aRow,
  BOSS,
  genderRule,
  OFFICE,
  turnedOn,
} from '@/modules/teaching/scheduling/gender-rule/testing/gender-rule.fakes';

const looser = { on: false, seen: true, confirmed: true };
const on = () => ({ rows: [turnedOn()] });
const off = () => [aRow({ value: false, updatedBy: BOSS })];

describe('PUT /settings/gender-rule: what is refused writes nothing', () => {
  it('403 for a role that may write every other setting', async () => {
    const { service, store, logged } = genderRule(on());
    const refused = { status: 403, response: { code: 'system_admin_only' } };
    await expect(service.save(looser, OFFICE)).rejects.toMatchObject(refused);
    expect(store.set).not.toHaveBeenCalled();
    expect(logged).toEqual([]);
  });

  it('428 for a looser rule without the second yes', async () => {
    const { service, store } = genderRule(on());
    const refused = { status: 428, response: { code: 'confirmation_required' } };
    const save = service.save({ ...looser, confirmed: false }, BOSS);
    await expect(save).rejects.toMatchObject(refused);
    expect(store.set).not.toHaveBeenCalled();
  });

  it('409 when somebody changed it after the page was read', async () => {
    const { service, store } = genderRule({ rows: off() });
    const refused = { status: 409, response: { code: 'gender_rule_changed' } };
    await expect(service.save(looser, BOSS)).rejects.toMatchObject(refused);
    expect(store.set).not.toHaveBeenCalled();
  });

  it('409 when somebody changes it between the check and the write', async () => {
    const { service, store, rows, logged } = genderRule(on());
    store.set.mockImplementationOnce(async (changes, by) => {
      rows.splice(0, 1, aRow({ value: false, version: 7, updatedBy: OFFICE }));
      await store.set(changes, by);
    });
    const refused = { status: 409, response: { code: 'gender_rule_changed' } };
    await expect(service.save(looser, BOSS)).rejects.toMatchObject(refused);
    expect(logged).toEqual([]);
  });

  it('a write that fails for another reason is no conflict', async () => {
    const { service, store } = genderRule(on());
    store.set.mockRejectedValueOnce(new Error('no line'));
    await expect(service.save(looser, BOSS)).rejects.toThrow('no line');
  });
});

describe('PUT /settings/gender-rule: what is saved', () => {
  it('a confirmed looser rule: value, log line, event, answer', async () => {
    const { service, logged, announced, rows } = genderRule(on());
    const view = await service.save(looser, BOSS);
    expect(view).toMatchObject({ on: false, changed: { by: 'name of boss' } });
    expect(rows).toMatchObject([{ key: 'gender_rule', value: false, updatedBy: BOSS }]);
    expect(logged).toEqual([
      expect.objectContaining({
        ...{ actorId: BOSS, entity: 'settings', action: 'gender_rule' },
        ...{ before: { gender_rule: true }, after: { gender_rule: false } },
      }),
    ]);
    expect(announced).toEqual([BOSS]);
  });

  it('a stricter rule asks nothing twice', async () => {
    const { service, logged } = genderRule({ rows: off() });
    const view = await service.save({ on: true, seen: false, confirmed: false }, BOSS);
    expect(view.on).toBe(true);
    expect(logged).toMatchObject([
      { before: { gender_rule: false }, after: { gender_rule: true } },
    ]);
  });

  it('works where the row is not there yet', async () => {
    const { service, rows } = genderRule({ rows: [] });
    expect((await service.save({ on: true, seen: false, confirmed: false }, BOSS)).on).toBe(true);
    expect(rows).toHaveLength(1);
  });

  it('the first save as it stood gives the row a writer, without a log line or an event', async () => {
    const { service, rows, logged, announced } = genderRule();
    await service.save({ on: false, seen: false, confirmed: false }, BOSS);
    expect(rows).toMatchObject([{ value: false, updatedBy: BOSS }]);
    expect([logged, announced]).toEqual([[], []]);
  });

  it('a later save as it stood writes nothing', async () => {
    const { service, store } = genderRule({ rows: off() });
    await service.save({ on: false, seen: false, confirmed: false }, BOSS);
    expect(store.set).not.toHaveBeenCalled();
  });

  it('the rule is turned off although the girls cannot be counted, and no number is said', async () => {
    const { service, rows, girlsWithMan } = genderRule(on());
    girlsWithMan.mockRejectedValueOnce(new Error('no line'));
    const view = await service.save(looser, BOSS);
    expect(view).toMatchObject({ on: false, girls_with_man: null });
    expect(rows).toMatchObject([{ value: false }]);
  });

  it('counts the girls after the write, so that a slow count never holds up the switch', async () => {
    const { service, store, girlsWithMan } = genderRule({ ...on(), girls: 4 });
    expect((await service.save(looser, BOSS)).girls_with_man).toBe(4);
    const [written = 0] = store.set.mock.invocationCallOrder;
    expect(girlsWithMan.mock.invocationCallOrder[0]).toBeGreaterThan(written);
  });

  it('stands even when the log or the event cannot be written', async () => {
    const { service, audit, events } = genderRule(on());
    audit.record.mockRejectedValueOnce(new Error('no log'));
    events.changed.mockRejectedValueOnce(new Error('no event'));
    expect((await service.save(looser, BOSS)).on).toBe(false);
  });
});
