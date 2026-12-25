import { describe, expect, it } from 'vitest';
import { INTEGRATION_GROUPS, integrationDef, isIntegrationSecretKey } from '../keys';

describe('the answers provider key in «التكاملات» (docs/77 §8)', () => {
  it('is a Vault secret in a group of its own, just before the chat GIFs', () => {
    expect(integrationDef('ANSWERS_API_KEY')).toMatchObject({
      group: 'answers',
      secret: true,
      i18n: 'integrations.keys.ANSWERS_API_KEY',
    });
    expect(isIntegrationSecretKey('ANSWERS_API_KEY')).toBe(true);
    expect(INTEGRATION_GROUPS.indexOf('answers')).toBe(INTEGRATION_GROUPS.indexOf('giphy') - 1);
  });
});
