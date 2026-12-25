import { describe, expect, it, vi } from 'vitest';
import type { ConfigStore } from '@/common/configuration/config-store/store/config-store.service';
import { TeacherFitSettings } from '@/modules/people/teachers/fit/teacher-fit.settings';
import type { TeachersSettings } from '@/modules/people/teachers/teachers.settings';

const OFF = { rows: [{ key: 'gender_rule', value: false }] };

function settings() {
  const read = vi.fn().mockResolvedValue({ gender_rule: true });
  const fresh = vi.fn().mockResolvedValueOnce({ rows: [] }).mockResolvedValue(OFF);
  const cached = { read } as unknown as TeachersSettings;
  const store = { fresh } as unknown as ConfigStore;
  return { rule: new TeacherFitSettings(cached, store), read, fresh };
}

describe('TeacherFitSettings', () => {
  it('for a save is on until a row says otherwise, read anew each time', async () => {
    const { rule, read, fresh } = settings();
    expect([await rule.forSave(), await rule.forSave()]).toEqual([true, false]);
    expect(fresh).toHaveBeenCalledTimes(2);
    expect(read).not.toHaveBeenCalled();
  });

  it('for a list comes through the cache alone', async () => {
    const { rule, fresh } = settings();
    expect(await rule.forList()).toBe(true);
    expect(fresh).not.toHaveBeenCalled();
  });
});
