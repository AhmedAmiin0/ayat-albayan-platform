// @vitest-environment jsdom
import { onlineManager } from '@tanstack/react-query';
import { act } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { REMEMBERED_MS } from '..';
import { moneyApp } from './money-form.fixture';

const pass = (ms: number) => act(async () => vi.advanceTimersByTimeAsync(ms));

afterEach(() => {
  vi.useRealTimers();
  onlineManager.setOnline(true);
});

/** 40 is sent and its answer lost; then the form is closed for `ms`. */
async function closedAfterLostAnswer(app: ReturnType<typeof moneyApp>, ms: number) {
  const first = app.open();
  await first.press(40);
  await app.asked[0]?.lose();
  first.close();
  vi.useFakeTimers();
  await pass(ms);
  vi.useRealTimers();
}

describe('useMoneySave: how long a save is known', () => {
  it('repeats the lost id almost an hour after its form closed', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const app = moneyApp();
    await closedAfterLostAnswer(app, REMEMBERED_MS - 60_000);
    await app.open().press(40);
    expect(app.ids()).toEqual(['r1', 'r1']);
  });

  it('runs the effects of a save whose form is closed by then', async () => {
    const app = moneyApp();
    const first = app.open();
    await first.press(40);
    first.close();
    await app.asked[0]?.answer({ amount: 40 });
    expect(app.settled.mock.calls).toEqual([[{ amount: 40 }, { amount: 40 }]]);
  });

  it('asks the server at once while the phone says it is offline, so the form can say why', async () => {
    onlineManager.setOnline(false);
    const app = moneyApp();
    const { press, form } = app.open();
    await press(40);
    await app.asked[0]?.lose();
    expect(form.current).toMatchObject({ saving: false, error: new TypeError('no answer') });
  });

  it.each([
    ['lost before the form opened', true],
    ['found on its way, and lost then', false],
  ])('repeats the id of a save %s, however long the form stays open', async (_when, before) => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const app = moneyApp();
    const first = app.open();
    await first.press(40);
    first.close();
    if (before) await app.asked[0]?.lose();
    const second = app.open();
    if (!before) await app.asked[0]?.lose();
    await pass(REMEMBERED_MS + 60_000);
    second.show({ standing: 70 });
    await second.press(40);
    expect(app.ids()).toEqual(['r1', 'r1']);
    await app.asked[1]?.answer({ amount: 40, replayed: true });
    expect(second.form.current.known).toBe(false);
  });
});
