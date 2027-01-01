import { describe, expect, it } from 'vitest';
import type { SettingGroup } from '../../groups';
import { isOwnedSettingKey } from '../../ownership';
import { settingDef, type SettingKey } from '../../registry';
import {
  OWNED_VALUE_GROUPS,
  VALUE_CONFIRM,
  VALUE_GROUP_IDS,
  VALUE_GROUPS,
  valueGroupKeys,
  type ValueGroupId,
} from '../value-groups';

// Until the screens read the registry directly, VALUE_GROUPS and the registry must agree.
const REGISTRY_GROUP: Record<ValueGroupId | keyof typeof OWNED_VALUE_GROUPS, SettingGroup> = {
  schedule: 'schedule', classroom: 'classroom', room_tools: 'classroom', classroom_server: 'classroom', reports: 'reports', accounts: 'accounts', payouts: 'payouts',
  uploads: 'uploads', academy: 'academy', messages: 'messaging', sales: 'sales', retention: 'retention', teachers: 'teachers',
  family: 'family', system: 'system', attend: 'attend',
  notifications: 'notifications', sending: 'safety', teacher_chat: 'teachers',
  crm: 'messaging', crm_connections: 'messaging',
};

const shown = Object.fromEntries(VALUE_GROUP_IDS.map((id) => [id, valueGroupKeys(id)]));
const groups: Record<string, readonly SettingKey[]> = { ...shown, ...OWNED_VALUE_GROUPS };

describe('«القيم» groups agree with the registry', () => {
  it.each(Object.entries(groups))('%s holds the keys the registry puts in its group', (id, keys) => {
    for (const key of keys) expect(settingDef(key).group).toBe(REGISTRY_GROUP[id as ValueGroupId]);
  });

  it('asks the confirmation the registry declares (plain = simple)', () => {
    for (const keys of Object.values(VALUE_GROUPS)) {
      for (const key of keys as readonly SettingKey[]) {
        const mine = VALUE_CONFIRM[key];
        expect(settingDef(key).confirm ?? null).toBe(mine === 'plain' ? 'simple' : (mine ?? null));
      }
    }
  });

  it('never lets «القيم» edit a key the API treats as owned', () => {
    for (const keys of Object.values(VALUE_GROUPS))
      for (const key of keys) expect(isOwnedSettingKey(key)).toBe(false);
  });
});
