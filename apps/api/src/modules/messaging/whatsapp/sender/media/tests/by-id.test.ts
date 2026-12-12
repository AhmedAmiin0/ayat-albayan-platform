import { describe, expect, it, vi } from 'vitest';
import { WaError } from '@/modules/messaging/whatsapp/whatsapp.types';
import { byIdOr, refusedNow } from '@/modules/messaging/whatsapp/sender/media';

// The rule voice notes and chat files share: upload, send by id; a failed upload or a refused send
// → the fallback once; a send that may have gone out is never followed by another.

const refused = () => new WaError('refused', { code: 131053, status: 400 });
const uncertain = () => new WaError('timed out', { code: null, status: 0, uncertain: true });
const stepsOf = () => ({
  upload: vi.fn(async () => 'media-1'),
  send: vi.fn(async (id: string) => ({ waMessageId: `wamid.${id}` })),
  instead: vi.fn(async () => ({ waMessageId: 'wamid.fallback' })),
});

describe('byIdOr', () => {
  it('uploads, then sends by the media id; no fallback', async () => {
    const steps = stepsOf();
    await expect(byIdOr(steps)).resolves.toEqual({ waMessageId: 'wamid.media-1' });
    expect(steps.send).toHaveBeenCalledWith('media-1');
    expect(steps.instead).not.toHaveBeenCalled();
  });

  it('any upload failure: the fallback once with its cause, nothing sent by id', async () => {
    const steps = stepsOf();
    const cause = new Error('network');
    steps.upload.mockRejectedValue(cause);
    await expect(byIdOr(steps)).resolves.toEqual({ waMessageId: 'wamid.fallback' });
    expect(steps.send).not.toHaveBeenCalled();
    expect(steps.instead).toHaveBeenCalledExactlyOnceWith(cause);
  });

  it('a refused send: the fallback once; an uncertain one is rethrown with no fallback', async () => {
    const steps = stepsOf();
    steps.send.mockRejectedValueOnce(refused());
    await expect(byIdOr(steps)).resolves.toEqual({ waMessageId: 'wamid.fallback' });
    steps.send.mockRejectedValueOnce(uncertain());
    await expect(byIdOr(steps)).rejects.toMatchObject({ info: { uncertain: true } });
    expect(steps.instead).toHaveBeenCalledTimes(1);
  });
});

describe('refusedNow', () => {
  it('only a definite 4xx answer, never uncertain, a 5xx or a non-WaError', () => {
    expect(refusedNow(refused())).toBe(true);
    expect(refusedNow(uncertain())).toBe(false);
    expect(refusedNow(new WaError('x', { code: null, status: 500 }))).toBe(false);
    expect(refusedNow(new WaError('x', { code: 1, status: 400, uncertain: true }))).toBe(false);
    expect(refusedNow(new Error('x'))).toBe(false);
  });
});
