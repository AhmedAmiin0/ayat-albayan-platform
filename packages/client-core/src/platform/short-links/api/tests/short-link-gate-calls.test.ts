import type { CallHandler } from '@ab/testing/mock-call';
import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../core/http';
import { parsedCall } from '../../../../core/http/testing/answering-call';
import { SHORT_LINK_GATE_KEY, shortLinkGateCalls } from '../short-link-gate-calls';
import { gateView } from '../../short-links.test-util';

const reading = (answer: CallHandler) => {
  const api = parsedCall();
  api.onRead(answer);
  return api;
};

const sending = (answer: unknown) => {
  const api = parsedCall();
  api.onWrite(() => answer);
  return api;
};

const failingWith = (status: number) =>
  reading(async () => {
    throw new ApiError(status, { code: 'short_link_not_found' });
  });

describe('the gate view', () => {
  it('answers the parsed view', async () => {
    const client = reading(async () => gateView);
    const q = shortLinkGateCalls(client.call).viewQuery('K7q2M9xT');
    expect(q.queryKey).toEqual([...SHORT_LINK_GATE_KEY, 'K7q2M9xT']);
    await expect(q.queryFn()).resolves.toEqual({ kind: 'view', view: gateView });
    expect(client.reads()).toEqual([{ method: 'GET', path: '/public/short-links/K7q2M9xT' }]);
  });

  it('turns a 404 into not_found', async () => {
    const q = shortLinkGateCalls(failingWith(404).call).viewQuery('K7q2M9xT');
    await expect(q.queryFn()).resolves.toEqual({ kind: 'not_found' });
  });

  it('never asks for a malformed code', async () => {
    const client = reading(async () => gateView);
    const q = shortLinkGateCalls(client.call).viewQuery('bad/code');
    await expect(q.queryFn()).resolves.toEqual({ kind: 'not_found' });
    expect(client.requests()).toEqual([]);
  });

  it('keeps any other failure an error', async () => {
    const q = shortLinkGateCalls(failingWith(500).call).viewQuery('K7q2M9xT');
    await expect(q.queryFn()).rejects.toThrow('API 500');
  });
});

describe('the gate writes', () => {
  it('opens signed in and through a WhatsApp code', async () => {
    const client = sending({ outcome: 'open', target: 'https://meet.google.com/x' });
    const gate = shortLinkGateCalls(client.call);
    await expect(gate.open('K7q2M9xT')).resolves.toEqual({
      outcome: 'open',
      target: 'https://meet.google.com/x',
    });
    const opened = { method: 'POST', path: '/public/short-links/K7q2M9xT/open' };
    expect(client.writes()).toEqual([opened]);
    await gate.otpVerify({ code: 'K7q2M9xT', phone: '+966500000004', otp: '123456' });
    expect(client.writes()).toContainEqual({
      method: 'POST',
      path: '/public/short-links/K7q2M9xT/otp/verify',
      body: { phone: '+966500000004', code: '123456' },
    });
  });

  it('starts a code with the phone only', async () => {
    const client = sending(undefined);
    await shortLinkGateCalls(client.call).otpStart({
      code: 'K7q2M9xT',
      phone: '+966500000004',
    });
    expect(client.writes()).toEqual([
      {
        method: 'POST',
        path: '/public/short-links/K7q2M9xT/otp/start',
        body: { phone: '+966500000004' },
      },
    ]);
  });

  it('rejects an outcome the schema does not know', async () => {
    await expect(
      shortLinkGateCalls(sending({ outcome: 'maybe' }).call).open('K7q2M9xT'),
    ).rejects.toThrow();
  });
});
