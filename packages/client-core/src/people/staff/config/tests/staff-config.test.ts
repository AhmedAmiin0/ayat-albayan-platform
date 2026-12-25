import { PUBLIC_CONFIG_QUERY_KEY, PUBLIC_SETTING_DEFAULTS, SETTING_DEFAULTS } from '@ab/settings';
import { hrConfigRoutes, hrSettingsView } from '@ab/shared';
import { describe, expect, it, vi } from 'vitest';
import { callWith } from '../../../../core/http';
import { hrSettingsMutations, hrSettingsQuery } from '../..';

const VIEW = hrSettingsView({ ...SETTING_DEFAULTS, ...PUBLIC_SETTING_DEFAULTS });

const answering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  return { request, call: callWith({ request }) };
};

describe('the settings of the staff module', () => {
  it('reads the switch, the parts and the values in one request', async () => {
    const { request, call } = answering(VIEW);
    await expect(hrSettingsQuery(call).queryFn()).resolves.toEqual(VIEW);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'GET', path: '/hr/settings' }),
    );
    expect(hrSettingsQuery(call).queryKey).toEqual(hrConfigRoutes.view.key.of({}));
  });

  it('turns the module or one part by its path, with only the switch in the body', async () => {
    const { request, call } = answering(VIEW);
    const { setPart } = hrSettingsMutations(call);
    await expect(setPart.mutationFn({ part: 'staff_file', on: true })).resolves.toEqual(VIEW);
    await setPart.mutationFn({ part: 'module', on: false });
    expect(request.mock.calls).toEqual([
      [
        expect.objectContaining({
          method: 'PUT',
          path: '/hr/settings/parts/staff_file',
          body: { on: true },
        }),
      ],
      [expect.objectContaining({ path: '/hr/settings/parts/module', body: { on: false } })],
    ]);
  });

  it('saves only the value that changes', async () => {
    const { request, call } = answering(VIEW);
    await hrSettingsMutations(call).saveValues.mutationFn({ papers_backup: true });
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'PATCH',
        path: '/hr/settings',
        body: { papers_backup: true },
      }),
    );
  });

  it('a switch makes the public switches stale and the roles, a value only the page itself', () => {
    const { setPart, saveValues } = hrSettingsMutations(answering(VIEW).call);
    expect(setPart.staleKeys()).toEqual([
      hrConfigRoutes.view.key.all,
      PUBLIC_CONFIG_QUERY_KEY,
      // Both apps keep the roles under this root; their staff rights are answered by the switches.
      ['roles'],
    ]);
    expect(saveValues.staleKeys()).toEqual([hrConfigRoutes.view.key.all]);
  });
});
