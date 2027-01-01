import { describe, expect, it } from 'vitest';
import {
  aRow,
  AT,
  BOSS,
  genderRule,
  OFFICE,
} from '@/modules/teaching/scheduling/gender-rule/testing/gender-rule.fakes';

const onFor = async (value: unknown) => {
  const { service } = genderRule({ rows: [aRow({ value, updatedBy: BOSS })] });
  return (await service.view(BOSS)).on;
};

describe('GET /settings/gender-rule (R-OPEN)', () => {
  it('is off until somebody stored a true', async () => {
    expect(await onFor(true)).toBe(true);
    for (const value of [false, null, 'true', 1, {}]) expect(await onFor(value)).toBe(false);
    expect((await genderRule({ rows: [] }).service.view(BOSS)).on).toBe(false);
  });

  it('names nobody while the row stands as the api made it', async () => {
    expect((await genderRule().service.view(BOSS)).changed).toBeNull();
    expect((await genderRule({ rows: [] }).service.view(BOSS)).changed).toBeNull();
  });

  it('names nobody either when somebody only described the setting', async () => {
    const { service } = genderRule({ rows: [aRow({ updatedBy: OFFICE })] });
    expect((await service.view(BOSS)).changed).toBeNull();
  });

  it('says who changed it last and when', async () => {
    const { service } = genderRule({ rows: [aRow({ value: true, updatedBy: BOSS })] });
    expect((await service.view(OFFICE)).changed).toEqual({ at: AT, by: 'name of boss' });
  });

  it('only the system admin may change it, also beside a role with every right on settings', async () => {
    const { service } = genderRule();
    expect((await service.view(BOSS)).may_change).toBe(true);
    expect((await service.view(OFFICE)).may_change).toBe(false);
    expect((await service.view('nobody')).may_change).toBe(false);
  });

  it('counts the girls who have a man now, also while the rule is off', async () => {
    const rows = [aRow({ value: false, updatedBy: BOSS })];
    const { service } = genderRule({ rows, girls: 2 });
    expect((await service.view(BOSS)).girls_with_man).toBe(2);
  });

  it('opens without a number when the girls cannot be counted', async () => {
    const { service, girlsWithMan } = genderRule();
    girlsWithMan.mockRejectedValueOnce(new Error('no line'));
    expect(await service.view(BOSS)).toMatchObject({ may_change: true, girls_with_man: null });
  });
});
