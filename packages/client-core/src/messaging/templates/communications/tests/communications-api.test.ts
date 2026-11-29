import { describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../../../../core/http';
import { communicationsCalls } from '../communications-api';

const PARITY = {
  source: 'legacy',
  roles: [{ role: 'chat', number_id: null, number_label: null, fields: [] }],
  differences: [],
};

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('communications calls', () => {
  it('reads the parity on the path of today', async () => {
    const { client, request } = clientAnswering(PARITY);
    await expect(communicationsCalls(client).parity()).resolves.toEqual(PARITY);
    expect(request.mock.calls).toEqual([
      [expect.objectContaining({ path: '/admin/communications/parity' })],
    ]);
  });

  it('switches the source with the source as the body', async () => {
    const { client, request } = clientAnswering({ source: 'module' });
    await expect(communicationsCalls(client).setSource('module')).resolves.toEqual({
      source: 'module',
    });
    expect(request.mock.calls).toEqual([
      [
        expect.objectContaining({
          method: 'POST',
          path: '/admin/communications/source',
          body: { source: 'module' },
        }),
      ],
    ]);
  });

  it('refuses a parity whose source it does not know', async () => {
    const { client } = clientAnswering({ ...PARITY, source: 'cloud' });
    await expect(communicationsCalls(client).parity()).rejects.toBeInstanceOf(ApiError);
  });
});
