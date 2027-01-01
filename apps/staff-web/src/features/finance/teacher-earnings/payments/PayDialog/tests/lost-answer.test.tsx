import { waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  leftDuringTheSave,
  mockApi,
  ONE,
  openDialog,
  payApp,
  payment,
  said,
  saidSame,
  TWO,
} from './pay-dialog.fixture';

vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

let app = payApp();
beforeEach(() => {
  app = payApp();
});

describe('PayDialog: after a payment without an answer', () => {
  it('lost for one lesson and pressed for another with the same amount: it is not called recorded', async () => {
    await leftDuringTheSave(app.client, ONE);
    await app.lose();
    const { dialog, type, pay, onSaved } = openDialog(app.client, { selected: TWO });
    type('20');
    mockApi.onWrite(() => payment(20));
    await pay(2);
    expect(await dialog.findByText(said(20))).toBeTruthy();
    expect(onSaved).not.toHaveBeenCalled();
    const [lost, again] = mockApi.writes().map(({ body }) => body);
    expect(lost).not.toHaveProperty('inDoubt');
    expect(again).toHaveProperty('inDoubt', true);
  });

  it('pressed again in the same form: it is not in doubt, so its late receipt is stored', async () => {
    const { type, pay } = openDialog(app.client);
    type('20');
    await pay(1);
    await app.lose();
    mockApi.onWrite(() => payment(20));
    await pay(2);
    for (const { body } of mockApi.writes()) expect(body).not.toHaveProperty('inDoubt');
  });

  it('the sum that counts a lost payment comes under the open form: it is not booked again', async () => {
    await leftDuringTheSave(app.client);
    await app.lose();
    const { dialog, type, pay, reads, onSaved } = openDialog(app.client);
    type('20');
    reads(20);
    mockApi.onWrite(() => payment(20));
    await pay(2);
    expect(await dialog.findByText(saidSame(20))).toBeTruthy();
    expect(onSaved).not.toHaveBeenCalled();
    const [lost, again] = mockApi.writes();
    expect(again?.body).toMatchObject({ clientRequestId: Object(lost?.body).clientRequestId });
  });

  it('and the sum counts it, pressed twice: neither press calls it recorded', async () => {
    await leftDuringTheSave(app.client);
    await app.lose();
    const { dialog, type, pay, reads, onSaved } = openDialog(app.client);
    type('20');
    reads(20);
    mockApi.onWrite(() => Promise.reject(new TypeError('network')));
    await pay(2);
    await waitFor(() => expect(app.client.isMutating()).toBe(0));
    mockApi.onWrite(() => payment(20));
    await pay(3);
    expect(await dialog.findByText(saidSame(20))).toBeTruthy();
    expect(onSaved).not.toHaveBeenCalled();
  });
});
