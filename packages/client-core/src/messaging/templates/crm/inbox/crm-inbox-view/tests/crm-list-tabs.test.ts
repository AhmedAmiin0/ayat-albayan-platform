import { describe, expect, it } from 'vitest';
import { crmListTabs } from '../crm-inbox-view';

describe('crmListTabs: the tabs a viewer sees, in screen order', () => {
  it('admin: all, unassigned, mine with the team strip', () => {
    expect(crmListTabs({ role: 'admin', keys: [], preview: undefined })).toEqual({
      tabs: ['all', 'unassigned', 'mine'],
      teamStrip: true,
    });
  });

  it('sales without inbox.read_all keep today’s list first; unassigned only with inbox.claim', () => {
    expect(crmListTabs({ role: 'sales', keys: [], preview: undefined }).tabs).toEqual([
      'today',
      'mine',
    ]);
    const claim = crmListTabs({ role: 'sales', keys: ['inbox.claim'], preview: undefined });
    expect(claim).toEqual({ tabs: ['today', 'mine', 'unassigned'], teamStrip: false });
  });

  it('sales with inbox.read_all get «all» instead of today’s list', () => {
    const keys = ['inbox.claim', 'inbox.read_all'];
    expect(crmListTabs({ role: 'sales', keys, preview: undefined }).tabs).toEqual([
      'mine',
      'unassigned',
      'all',
    ]);
  });

  it('a teacher has only her students’ chats', () => {
    expect(crmListTabs({ role: 'teacher', keys: [], preview: undefined })).toEqual({
      tabs: ['students'],
      teamStrip: false,
    });
  });

  it('a preview shows that role’s system keys, never today’s list or the team strip', () => {
    const sales = crmListTabs({ role: 'admin', keys: [], preview: 'sales' });
    expect(sales.tabs).not.toContain('today');
    expect(sales.teamStrip).toBe(false);
    expect(crmListTabs({ role: 'admin', keys: [], preview: 'teacher' }).tabs).toEqual(['students']);
  });
});
