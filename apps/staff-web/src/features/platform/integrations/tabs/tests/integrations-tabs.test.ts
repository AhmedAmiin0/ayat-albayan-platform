import { describe, expect, it } from 'vitest';
import { INTEGRATIONS_PAGE_GROUPS } from '@/features/platform/integrations';
import {
  INTEGRATIONS_TABS,
  integrationsTabOf,
  integrationsTabSearch,
  integrationsTabSearchOf,
  TAB_GROUPS,
} from '@/features/platform/integrations';

describe('integrations tabs (UX-R2-11)', () => {
  it('every page group sits in exactly one tab, in the page order', () => {
    const flat = INTEGRATIONS_TABS.flatMap((tab) => TAB_GROUPS[tab]);
    expect(flat).toEqual([...INTEGRATIONS_PAGE_GROUPS]);
  });

  it('a group finds its own tab', () => {
    expect(integrationsTabOf('web_push')).toBe('notifications');
    expect(integrationsTabOf('stripe')).toBe('payment');
    expect(integrationsTabOf('calls')).toBe('live');
  });

  it('a group outside this page falls back to the default tab', () => {
    expect(integrationsTabOf('kapso')).toBe('live');
  });

  it('?tab= keeps a known tab and drops anything else', () => {
    expect(integrationsTabSearch.parse({ tab: 'storage' })).toEqual({ tab: 'storage' });
    expect(integrationsTabSearch.parse({ tab: 'safety' })).toEqual({ tab: undefined });
    expect(integrationsTabSearch.parse({})).toEqual({});
  });

  it('the default tab leaves ?tab= out of the URL', () => {
    expect(integrationsTabSearchOf('live')).toEqual({ tab: undefined });
    expect(integrationsTabSearchOf('fx')).toEqual({ tab: 'fx' });
  });
});
