import { describe, expect, it } from 'vitest';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { evolutionCalls } from '../evolution-api';

const ID = '6f1c2a40-0b7e-4c2f-9d1a-3e5b7c9d1f20';
const AT = '2026-11-27T10:00:00.000Z';
const BASE = `/admin/numbers/${ID}/evolution`;
const SYNC = {
  synced: false,
  checked_at: AT,
  parts: { instance: 'synced', settings: 'drift', webhook: 'failed', proxy: 'skipped' },
};

describe('evolution calls', () => {
  it('reads the state and the qr of one number on the paths of today', async () => {
    const api = answeringCall({ state: 'open', checked_at: AT });
    await expect(evolutionCalls(api.call).state(ID)).resolves.toEqual({
      state: 'open',
      checked_at: AT,
    });
    api.answer('GET', `${BASE}/qr`, { state: 'close', qr: null, pairing_code: null });
    await evolutionCalls(api.call).qr(ID);
    expect(api.reads().map((r) => r.path)).toEqual([`${BASE}/state`, `${BASE}/qr`]);
  });

  it('saves the config, pushes with no body and reads the sync back', async () => {
    const api = answeringCall(SYNC);
    const calls = evolutionCalls(api.call);
    const config = { proxy: { enabled: false } };
    await expect(calls.saveConfig({ id: ID, config })).resolves.toEqual(SYNC);
    await calls.push(ID);
    await calls.verify(ID);
    expect(api.requests()).toEqual([
      { method: 'PUT', path: `${BASE}/config`, body: config },
      { method: 'POST', path: `${BASE}/sync` },
      { method: 'GET', path: `${BASE}/sync` },
    ]);
  });

  it('refuses an answer that is not a sync view', async () => {
    const api = answeringCall({ synced: 'yes' });
    await expect(evolutionCalls(api.call).verify(ID)).rejects.toThrow();
  });
});
