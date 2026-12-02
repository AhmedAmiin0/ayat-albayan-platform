import { VALUE_GROUPS } from '@ab/settings';
import { describe, expect, it } from 'vitest';
import { RENEWAL_SEARCH } from './renewal-group';

describe('RENEWAL_SEARCH', () => {
  it('opens the values group that holds renewal_alert_remaining', () => {
    expect(RENEWAL_SEARCH).toHaveProperty('group');
    const group = Object.values(RENEWAL_SEARCH)[0];
    const keys = Object.entries(VALUE_GROUPS).find(([id]) => id === group)?.[1] ?? [];
    expect(keys).toContain('renewal_alert_remaining');
  });
});
