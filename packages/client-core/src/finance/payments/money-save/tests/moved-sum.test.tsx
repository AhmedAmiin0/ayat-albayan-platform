// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { moneyApp } from './money-form.fixture';

describe('useMoneySave: the sum that a lost payment moved itself', () => {
  it('repeats the id in a form opened during the save, though the server counts it', async () => {
    const app = moneyApp();
    const first = app.open();
    await first.press(40);
    first.close();
    const second = app.open();
    await app.asked[0]?.lose();
    second.show({ standing: 40 });
    await second.press(40);
    expect(app.ids()).toEqual(['r1', 'r1']);
  });

  it('lost twice, a form opened on the sum it moved repeats it and hears that it is earlier', async () => {
    const app = moneyApp();
    const first = app.open();
    await first.press(40);
    await app.asked[0]?.lose();
    first.show({ standing: 40 });
    await first.press(40);
    await app.asked[1]?.lose();
    expect(first.form.current.last?.mark.standing).toBe(0);
    first.close();
    const later = app.open({ standing: 40 });
    await later.press(40);
    await app.asked[2]?.answer({ amount: 40, replayed: true });
    expect(app.ids()).toEqual(['r1', 'r1', 'r1']);
    expect(later.form.current.earlier).toMatchObject({ amount: 40 });
  });

  it('counts what the form had booked before the list does, where the form works that out', async () => {
    const app = moneyApp();
    const standing = (last?: { answer: { amount: number } | undefined }) =>
      last?.answer?.amount ?? 0;
    const first = app.open({ standing, fits: () => false });
    await first.press(60);
    await app.asked[0]?.answer({ amount: 40 });
    await first.press(5);
    await app.asked[1]?.lose();
    first.close();
    await app.open({ standing: 40 }).press(5);
    expect(app.ids()).toEqual(['r1', 'r2', 'r2']);
  });

  it('forgotten once it is voided or refunded, it does not answer the next payment', async () => {
    const app = moneyApp();
    const first = app.open();
    await first.press(40);
    await app.asked[0]?.lose();
    first.close();
    app.forget('payment p1');
    await app.open().press(40);
    expect(app.ids()).toEqual(['r1', 'r2']);
  });

  it('forgets no other target and no save still on its way', async () => {
    const app = moneyApp();
    const other = app.open({ target: 'payment p2' });
    await other.press(70);
    await app.asked[0]?.lose();
    const form = app.open();
    await form.press(40);
    app.forget('payment p1');
    await form.press(40);
    await other.press(70);
    expect(app.ids()).toEqual(['r1', 'r2', 'r1']);
  });
});
