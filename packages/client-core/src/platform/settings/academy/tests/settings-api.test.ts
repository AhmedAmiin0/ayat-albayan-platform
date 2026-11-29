import { SETTING_DEFAULTS } from '@ab/settings';
import { describe, expect, it, vi } from 'vitest';
import { callWith } from '../../../../core/http';
import { settingsCalls } from '..';

const lists = { saved: ['late_cancel_hours'], moved: [], invalid: [] };

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('settings calls', () => {
  it('reads every setting on the path of today', async () => {
    const { client, request } = clientAnswering(SETTING_DEFAULTS);
    await expect(settingsCalls(client).view()).resolves.toEqual(SETTING_DEFAULTS);
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ path: '/settings' }));
  });

  it('refuses settings outside the shared schema', async () => {
    const { client } = clientAnswering({ ...SETTING_DEFAULTS, reminder_minutes_before: 1 });
    await expect(settingsCalls(client).view()).rejects.toMatchObject({
      body: { code: 'bad_response' },
    });
  });

  it('sends only the changed fields and reads the per-key lists back', async () => {
    const answer = { ...SETTING_DEFAULTS, ...lists };
    const { client, request } = clientAnswering(answer);
    await expect(settingsCalls(client).update({ lateCancelHours: 24 })).resolves.toEqual(answer);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'PATCH',
        path: '/settings',
        body: { lateCancelHours: 24 },
      }),
    );
  });

  it('refuses a write answer without its lists', async () => {
    const { client } = clientAnswering(SETTING_DEFAULTS);
    await expect(settingsCalls(client).update({})).rejects.toMatchObject({
      body: { code: 'bad_response' },
    });
  });
});
