import { describe, expect, it } from 'vitest';
import { INTEGRATION_ENUMS, INTEGRATION_GROUPS, INTEGRATION_KEYS } from '../keys/keys';

// The integrations form shows the groups and keys in this order, and `secret` decides whether a
// value is ever returned. The file changes only with a PR that changes a key.
describe('the integration keys (R-GND-01)', () => {
  it('keep their groups, order, secrecy and fixed values', async () => {
    const kept = { groups: INTEGRATION_GROUPS, keys: INTEGRATION_KEYS, enums: INTEGRATION_ENUMS };
    await expect(`${JSON.stringify(kept, null, 1)}\n`).toMatchFileSnapshot(
      './__snapshots__/integrations.json',
    );
  });
});
