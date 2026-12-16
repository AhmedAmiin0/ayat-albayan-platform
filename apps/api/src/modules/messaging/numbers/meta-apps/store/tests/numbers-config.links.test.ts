import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  numbersOverlay,
  setNumbersOverlay,
} from '@/common/configuration/integrations/numbers-overlay';
import { configWith } from '@/modules/messaging/numbers/config/numbers.config.fakes';
import { numberRow } from '@/modules/messaging/numbers/numbers.fakes';
import { linkedApps, META_APP_ID } from './meta-apps.fakes';

afterEach(() => setNumbersOverlay(null));

const linked = numberRow({ meta_app_id: META_APP_ID });
const rows = () => vi.fn(async () => [linked]);
const noOwnSecrets = vi.fn(async () => ({}));

describe('NumbersConfig with linked Meta apps (docs/71 part 1)', () => {
  it('module: the linked default fills the role keys and its number from the app, one load', async () => {
    const load = vi.fn(async () => linkedApps());
    await configWith('module', {
      defaults: rows(),
      all: rows(),
      load,
      read: noOwnSecrets,
    }).refresh();
    expect(numbersOverlay()?.values).toMatchObject({
      WA_ACCESS_TOKEN: 'app-token-fake',
      WA_APP_ID: '3000000009',
      WA_APP_SECRET: 'app-secret-fake',
    });
    expect(numbersOverlay()).toMatchObject({ versions: { notifications: 'v23.0' } });
    const [n] = numbersOverlay()?.numbers ?? [];
    expect(n?.appSecret).toBe('app-secret-fake');
    expect(n?.verifyToken).toBe('app-verify-fake');
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('legacy: no app is read and the overlay stays off', async () => {
    const load = vi.fn(async () => linkedApps());
    await configWith('legacy', {
      defaults: rows(),
      all: rows(),
      load,
      read: noOwnSecrets,
    }).refresh();
    expect(load).not.toHaveBeenCalled();
    expect(numbersOverlay()).toBeNull();
  });
});
