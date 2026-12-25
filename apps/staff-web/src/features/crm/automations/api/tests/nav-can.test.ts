import { describe, expect, it } from 'vitest';
import { automationsNavCan } from '@/features/crm/automations/api';

describe('the nav with the automations switch', () => {
  it('hides the automations entry while off, whatever the keys say', () => {
    expect(automationsNavCan(() => true, false)('automation.manage')).toBe(false);
    expect(automationsNavCan(() => true, false)('inbox.read')).toBe(true);
    expect(automationsNavCan(() => true, true)('automation.manage')).toBe(true);
    expect(automationsNavCan(() => false, true)('automation.manage')).toBe(false);
  });
});
