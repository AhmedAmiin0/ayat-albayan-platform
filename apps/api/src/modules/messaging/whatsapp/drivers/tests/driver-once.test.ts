import { describe, expect, it } from 'vitest';
import { promisesOnce } from '@/modules/messaging/whatsapp/drivers/driver-caps';
import {
  EVO_BAILEYS,
  EVO_CLOUD,
} from '@/modules/messaging/whatsapp/drivers/evolution/evolution.fakes';
import { CRM_ENV } from '@/modules/messaging/whatsapp/drivers/crm/crm.fakes';

const META = {
  base: 'http://x',
  version: 'v21.0',
  phoneNumberId: 'p',
  wabaId: 'w',
  accessToken: 't',
};

describe('promisesOnce: a job row goes at most once', () => {
  it('Meta and Kapso answer a send at once', () => {
    expect([META, { ...META, provider: 'kapso' as const, apiKey: 'k' }].map(promisesOnce)).toEqual([
      true,
      true,
    ]);
  });

  it('the CRM, Evolution and an unconfigured line cannot promise it', () => {
    expect([CRM_ENV, EVO_BAILEYS, EVO_CLOUD, null, undefined].map(promisesOnce)).toEqual([
      false,
      false,
      false,
      false,
      false,
    ]);
  });
});
