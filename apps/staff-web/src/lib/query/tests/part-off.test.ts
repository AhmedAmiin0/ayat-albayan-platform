import { ApiError, pathKey } from '@ab/client-core';
import { PUBLIC_CONFIG_QUERY_KEY } from '@ab/settings';
import { hrConfigRoutes, HR_PART_OFF } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { createQueryClient } from '@/lib/query';

const SWITCHES = [PUBLIC_CONFIG_QUERY_KEY, hrConfigRoutes.view.key.all];
const off = () => Promise.reject(new ApiError(404, { code: HR_PART_OFF }));

function clientWithSwitches() {
  const client = createQueryClient();
  for (const key of SWITCHES) client.setQueryData(key, {});
  const areStale = () => SWITCHES.map((key) => client.getQueryState(key)?.isInvalidated);
  return { client, areStale };
}

describe('an answer that a staff part is off (docs/81 §1)', () => {
  it('to a read: the switches are asked again, so the page and its menu row go', async () => {
    const { client, areStale } = clientWithSwitches();
    const read = client.query({ queryKey: pathKey('/hr/staff'), queryFn: off, retry: false });
    await expect(read).rejects.toBeInstanceOf(ApiError);
    expect(areStale()).toEqual([true, true]);
  });

  it('to a write too', async () => {
    const { client, areStale } = clientWithSwitches();
    const write = client.getMutationCache().build(client, { mutationFn: off });
    await expect(write.execute(undefined)).rejects.toBeInstanceOf(ApiError);
    expect(areStale()).toEqual([true, true]);
  });

  it('another «not found» leaves the switches alone', async () => {
    const { client, areStale } = clientWithSwitches();
    const gone = () => Promise.reject(new ApiError(404, { code: 'staff_not_found' }));
    const read = client.query({ queryKey: pathKey('/hr/staff'), queryFn: gone, retry: false });
    await expect(read).rejects.toBeInstanceOf(ApiError);
    expect(areStale()).toEqual([false, false]);
  });
});
