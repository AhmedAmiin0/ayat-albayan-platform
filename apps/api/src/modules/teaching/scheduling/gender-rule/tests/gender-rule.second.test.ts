import { describe, expect, it } from 'vitest';
import type { SecondQuestion } from '@/modules/teaching/scheduling/gender-rule/gender-rule.second.port';
import {
  aRow,
  BOSS,
  genderRule,
  turnedOn,
} from '@/modules/teaching/scheduling/gender-rule/testing/gender-rule.fakes';

const second: SecondQuestion = {
  key: 'second_question',
  read: (stored) => (typeof stored === 'number' ? stored : 0),
  isLooser: (from, to) => to > from,
};
const secondRow = (value: number) => aRow({ key: second.key, value, updatedBy: BOSS });
const same = { on: true, seen: true };

describe('a second question saved with the rule', () => {
  it('is not there until a part of the academy asks it', async () => {
    const { service, store } = genderRule();
    expect((await service.view(BOSS)).second).toBeNull();
    const save = service.save({ ...same, second: { value: 9, seen: 0 }, confirmed: true }, BOSS);
    await expect(save).rejects.toMatchObject({ status: 400 });
    expect(store.set).not.toHaveBeenCalled();
  });

  it('goes with the same write and is asked once more when it is looser', async () => {
    const { service, store, logged, announced } = genderRule({ second, rows: [turnedOn()] });
    const answer = { ...same, second: { value: 9, seen: 0 } };
    const unconfirmed = service.save({ ...answer, confirmed: false }, BOSS);
    await expect(unconfirmed).rejects.toMatchObject({ status: 428 });
    const view = await service.save({ ...answer, on: false, confirmed: true }, BOSS);
    expect(view).toMatchObject({ on: false, second: 9 });
    expect(store.set).toHaveBeenCalledTimes(1);
    expect(logged).toMatchObject([
      {
        before: { gender_rule: true, second_question: 0 },
        after: { gender_rule: false, second_question: 9 },
      },
    ]);
    expect(announced).toEqual([BOSS]);
  });

  it('lowered asks nothing, and changed meanwhile is refused', async () => {
    const { service } = genderRule({ second, rows: [turnedOn(), secondRow(12)] });
    const stale = { ...same, second: { value: 5, seen: 9 }, confirmed: true };
    await expect(service.save(stale, BOSS)).rejects.toMatchObject({ status: 409 });
    const fresh = { ...same, second: { value: 5, seen: 12 }, confirmed: false };
    expect((await service.save(fresh, BOSS)).second).toBe(5);
  });

  it('left out stays as it is', async () => {
    const { service, rows } = genderRule({ second, rows: [turnedOn(), secondRow(12)] });
    await service.save({ on: false, seen: true, confirmed: true }, BOSS);
    expect(rows.find((r) => r.key === second.key)).toMatchObject({ value: 12, version: 1 });
  });
});
