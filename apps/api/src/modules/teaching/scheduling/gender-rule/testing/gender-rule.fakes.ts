import { vi } from 'vitest';
import type { AuditEntry } from '@/common/audit/audit.service';
import {
  ConfigConflictError,
  type ConfigChange,
  type ConfigRow,
} from '@/common/configuration/config-store/config-store.types';
import type { ProfileRecord, RoleRecord } from '@/modules/people/roles';
import { FakeRoleStore, systemRoles } from '@/modules/people/roles/roles.fakes';
import { GenderRuleEditor } from '@/modules/teaching/scheduling/gender-rule/gender-rule.editor';
import { GenderRuleLog } from '@/modules/teaching/scheduling/gender-rule/gender-rule.log';
import type { SecondQuestion } from '@/modules/teaching/scheduling/gender-rule/gender-rule.second.port';
import { GenderRuleService } from '@/modules/teaching/scheduling/gender-rule/gender-rule.service';
import { GenderRuleSettings } from '@/modules/teaching/scheduling/gender-rule/gender-rule.settings';

export const BOSS = 'boss';
export const OFFICE = 'office';
export const AT = '2027-01-04T09:00:00.000Z';

const profile = (id: string, over: Partial<ProfileRecord> = {}): ProfileRecord => ({
  ...{ id, full_name: `name of ${id}`, role: 'admin', role_id: null },
  ...over,
});

/** A role the academy made itself, with every right on settings and roles. */
const officeRole: RoleRecord = {
  id: 'office-role',
  key: 'office',
  name_ar: 'office',
  name_en: null,
  base_role: 'admin',
  is_system: false,
  permissions: ['settings.read', 'settings.write', 'roles.manage'],
};

/** The row the api makes at its start: nobody has written it. */
export const aRow = (over: Partial<ConfigRow> = {}): ConfigRow => ({
  ...{ key: 'gender_rule', value: null, version: 1, updatedAt: AT, updatedBy: null },
  ...{ description: null, descriptionSeed: null, descriptionEdited: false, retiredAt: null },
  ...over,
});

/** The row after a system admin turned the rule on. */
export const turnedOn = (): ConfigRow => aRow({ value: true, updatedBy: BOSS });

interface World {
  rows?: ConfigRow[];
  second?: SecondQuestion;
  /** How many girls have a man now. */
  girls?: number;
}

/** The service over rows in memory, with what it wrote, logged and announced. */
export function genderRule({ rows = [aRow()], second, girls = 0 }: World = {}) {
  const logged: AuditEntry[] = [];
  const announced: string[] = [];
  const audit = { record: vi.fn((entry: AuditEntry) => Promise.resolve(void logged.push(entry))) };
  const events = { changed: vi.fn((by: string) => Promise.resolve(void announced.push(by))) };
  const write = ({ key, value, expectedVersion }: ConfigChange, by: string): void => {
    const held = rows.find((r) => r.key === key) ?? aRow({ key, version: 0 });
    if (held.version !== expectedVersion) throw new ConfigConflictError(key, held.version);
    const others = rows.filter((r) => r.key !== key);
    const next = { ...held, value, updatedBy: by, version: held.version + 1 };
    rows.splice(0, rows.length, ...others, next);
  };
  const store = {
    fresh: () => Promise.resolve({ rev: 1, rows: [...rows] }),
    set: vi.fn(async (changes: readonly ConfigChange[], by: string) => {
      for (const change of changes) write(change, by);
    }),
    names: (ids: readonly string[]) =>
      Promise.resolve(new Map(ids.map((id) => [id, `name of ${id}`]))),
  };
  const roles = new FakeRoleStore(
    [...systemRoles(), officeRole],
    [profile(BOSS), profile(OFFICE, { role_id: officeRole.id })],
  );
  const girlsWithMan = vi.fn(() => Promise.resolve(girls));
  const service = new GenderRuleService(
    new GenderRuleSettings(store as never, second),
    new GenderRuleEditor(roles),
    { girlsWithMan } as never,
    new GenderRuleLog(audit as never, events as never),
  );
  return { service, store, audit, events, logged, announced, rows, girlsWithMan };
}
