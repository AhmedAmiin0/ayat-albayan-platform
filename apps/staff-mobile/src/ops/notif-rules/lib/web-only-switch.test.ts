import type { NotificationEntryView } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import { catalogueV2 } from '@/ops/notif-rules/testing/rules-fixtures';
import { whenOf } from '@/ops/settings/catalogue-words';
import { controlOf, webOnlyLine } from './rule-words';

const row = (enabled: boolean): NotificationEntryView => {
  const found = catalogueV2.entries.find((e) => e.key === 'package_renewal');
  if (!found?.rule) throw new Error('the catalogue has no package_renewal');
  return { ...found, rule: { ...found.rule, enabled } };
};

describe('the package renewal on the phone', () => {
  test('off: no switch, because the list to read first is on the website', () => {
    expect(controlOf(row(false), true)).toEqual({ kind: 'none' });
    expect(webOnlyLine(row(false))).toBe(t.mobileNotificationRules.onFromWebsite);
    expect(whenOf(row(false))).toContain(t.notificationCatalogue.entries.package_renewal.trigger);
  });

  test('on: the switch turns it off here too', () => {
    expect(controlOf(row(true), true)).toEqual({ kind: 'switch', enabled: true });
    expect(controlOf(row(true), false)).toEqual({ kind: 'none' });
    expect(webOnlyLine(row(true))).toBeNull();
  });
});
