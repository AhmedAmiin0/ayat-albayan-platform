import { describe, expect, it } from 'vitest';
import { agoraHexKey } from '../../agora';
import { integrationSecretCheck, integrationValueValid } from '../../checks';
import { INTEGRATION_GROUPS, INTEGRATION_KEYS } from '../keys';

const HEX = '0123456789abcdef0123456789ABCDEF';

describe('the agora group (docs/82 §6)', () => {
  it('sits after the two LiveKit groups: the ids are plain, the secrets go to Vault', () => {
    expect(INTEGRATION_GROUPS[INTEGRATION_GROUPS.indexOf('livekit_cloud') + 1]).toBe('agora');
    const keys = INTEGRATION_KEYS.filter((d) => d.group === 'agora').map((d) => [d.key, d.secret]);
    expect(keys).toEqual([
      ['AGORA_APP_ID', false],
      ['AGORA_APP_CERTIFICATE', true],
      ['AGORA_CUSTOMER_ID', false],
      ['AGORA_CUSTOMER_SECRET', true],
      ['AGORA_WEBHOOK_SECRET', true],
    ]);
  });

  it('the App ID and the certificate are 32 hex characters, as the token code needs them', () => {
    const certificate = integrationSecretCheck('AGORA_APP_CERTIFICATE');
    expect(agoraHexKey.safeParse(HEX).success).toBe(true);
    expect(integrationValueValid('AGORA_APP_ID', HEX)).toBe(true);
    expect(certificate.safeParse(HEX).success).toBe(true);
    for (const wrong of [HEX.slice(1), `${HEX}0`, HEX.replace('f', 'g'), 'my-app']) {
      expect(integrationValueValid('AGORA_APP_ID', wrong)).toBe(false);
      expect(certificate.safeParse(wrong).success).toBe(false);
    }
  });

  it('a customer id holds no colon: it is the user name of a Basic header', () => {
    expect(integrationValueValid('AGORA_CUSTOMER_ID', HEX)).toBe(true);
    expect(integrationValueValid('AGORA_CUSTOMER_ID', `${HEX}:x`)).toBe(false);
    expect(integrationValueValid('AGORA_CUSTOMER_ID', 'a b')).toBe(false);
  });

  it('the other two secrets are free text', () => {
    expect(integrationSecretCheck('AGORA_CUSTOMER_SECRET').safeParse('s').success).toBe(true);
    expect(integrationSecretCheck('AGORA_WEBHOOK_SECRET').safeParse('n-3_x').success).toBe(true);
  });
});
