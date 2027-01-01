import type { SettingsMetaResponse } from '@ab/settings';
import { settings } from '@/ops/shared/fixtures';
import { aRule } from './gender-rule.builder';

export const meta: SettingsMetaResponse = {
  meta: {
    booking_horizon_weeks: {
      updatedAt: '2026-10-20T09:00:00Z',
      updatedBy: 'a0000000-0000-4000-8000-000000000001',
      updatedByName: 'سارة',
    },
  },
};

/** Who may write the values may change the rule here; a test of the rule sets its own right. */
const settingsOrRule = (permissions: string[], path: string) =>
  path === '/settings/gender-rule'
    ? aRule({ may_change: permissions.includes('settings.write') })
    : settings;

export const valuesAnswer = (permissions: string[]) => (path: string) =>
  Promise.resolve(
    path === '/auth/me'
      ? { role: 'admin', permissions }
      : path === '/config/meta'
        ? meta
        : settingsOrRule(permissions, path),
  );

export const WRITER = ['settings.read', 'settings.write'];
export const READER = ['settings.read'];
