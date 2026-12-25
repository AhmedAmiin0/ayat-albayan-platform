import { describe, expect, it } from 'vitest';
import ar from '../../../../../../i18n/ar.json' with { type: 'json' };
import en from '../../../../../../i18n/en.json' with { type: 'json' };
import {
  AUDIENCE_GROUPS,
  BROADCAST_OUTCOMES,
  BROADCAST_STATES,
  HOLD_REASONS,
  LEFT_OUT_REASONS,
  STOP_REASONS,
  WAIT_REASONS,
} from '..';

const LISTS = [
  ['states', BROADCAST_STATES],
  ['outcomes', BROADCAST_OUTCOMES],
  ['reasons', LEFT_OUT_REASONS],
  ['stopReasons', STOP_REASONS],
  ['waitReasons', WAIT_REASONS],
  ['holdReasons', HOLD_REASONS],
  ['groups', AUDIENCE_GROUPS],
] as const;

describe('every campaign word in both languages', () => {
  it.each(LISTS)('%s', (key, words) => {
    for (const lang of [ar, en]) {
      const table: Record<string, string> = lang.crm.campaigns[key];
      for (const word of words) expect(table[word]?.length).toBeGreaterThan(0);
    }
  });

  it('the module is «الحملات» wherever a person reads it', () => {
    expect(ar.crm.campaigns.title).toBe('الحملات');
    expect(ar.crmSections.rows.broadcasts.name).toBe('الحملات');
    expect(ar.crmSections.rows.broadcasts.extra).toBe('حد يومي: 250 رسالة');
    expect(ar.permissions.items['broadcast.send']).toBe('إرسال الحملات');
    expect(en.crmSections.rows.broadcasts.name).toBe('Campaigns');
    expect(JSON.stringify(ar.crm.campaigns)).not.toContain('البث');
  });
});
