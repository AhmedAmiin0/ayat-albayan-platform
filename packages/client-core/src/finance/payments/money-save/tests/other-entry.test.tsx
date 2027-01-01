// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { moneyApp } from './money-form.fixture';

/** The payment of 40 is booked without an answer, its form is closed, and nothing is read yet. */
async function lostAndClosed() {
  const app = moneyApp();
  const first = app.open();
  await first.press(40);
  await app.asked[0]?.lose();
  first.close();
  return app;
}

describe('useMoneySave: whether a booking is what the open form asked for', () => {
  it('repeats the lost id from a form opened before the sum moved, and says it is in doubt', async () => {
    const app = await lostAndClosed();
    const second = app.open();
    second.show({ standing: 40 });
    await second.press(40);
    await app.asked[1]?.answer({ amount: 40, replayed: true });
    expect(app.ids()).toEqual(['r1', 'r1']);
    expect(second.form.current.last?.asked).toBe(false);
    await second.press(40);
    expect(app.ids()).toEqual(['r1', 'r1', 'r2']);
  });

  it('stays in doubt when that repeat is lost as well', async () => {
    const app = await lostAndClosed();
    const second = app.open();
    second.show({ standing: 40 });
    await second.press(40);
    await app.asked[1]?.lose();
    await second.press(40);
    await app.asked[2]?.answer({ amount: 40, replayed: true });
    expect(app.ids()).toEqual(['r1', 'r1', 'r1']);
    expect(second.form.current.last?.asked).toBe(false);
  });

  it('is in doubt also while the sum stands: a refund made elsewhere may have set it back', async () => {
    const app = await lostAndClosed();
    const second = app.open();
    await second.press(40);
    await app.asked[1]?.lose();
    second.show({ standing: 40 });
    await second.press(40);
    await app.asked[2]?.answer({ amount: 40, replayed: true });
    expect(app.ids()).toEqual(['r1', 'r1', 'r1']);
    expect(second.form.current.last?.asked).toBe(false);
  });

  it('is not in doubt in the form that was told of the loss', async () => {
    const app = moneyApp();
    const form = app.open();
    await form.press(40);
    await app.asked[0]?.lose();
    form.show({ standing: 40 });
    await form.press(40);
    await app.asked[1]?.answer({ amount: 40, replayed: true });
    expect(app.ids()).toEqual(['r1', 'r1']);
    expect(form.form.current.last?.asked).toBe(true);
  });

  it('asks the form about a save found on its way, once: a later entry changes nothing', async () => {
    const app = moneyApp();
    const first = app.open();
    await first.press(40);
    first.close();
    const second = app.open({ fits: () => false });
    await app.asked[0]?.answer({ amount: 40 });
    expect(second.form.current.last?.asked).toBe(false);
    second.show({ fits: () => true });
    expect(second.form.current.last?.asked).toBe(false);
  });

  it('asks about its own save too, whose entry may be changed by then', async () => {
    const app = moneyApp();
    const fits = vi.fn(() => false);
    const { form, press } = app.open({ fits });
    await press(40);
    expect(fits).not.toHaveBeenCalled();
    await app.asked[0]?.answer({ amount: 40 });
    expect(fits).toHaveBeenCalledWith(
      { amount: 40 },
      { input: { amount: 40 }, own: true, bookedBy: [{ amount: 40 }] },
    );
    expect(form.current.last?.asked).toBe(false);
  });
});
