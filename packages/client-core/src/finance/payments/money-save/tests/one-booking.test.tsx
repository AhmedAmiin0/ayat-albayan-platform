// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { moneyApp } from './money-form.fixture';

describe('useMoneySave: a payment is booked once', () => {
  it('sends two quick presses as one request', async () => {
    const app = moneyApp();
    await app.open().press(40, 40);
    expect(app.ids()).toEqual(['r1']);
  });

  it('repeats the id of a lost answer, also when the server counts it by then', async () => {
    const app = moneyApp();
    const { press, show } = app.open();
    await press(40);
    await app.asked[0]?.lose();
    show({ standing: 40 });
    await press(40);
    expect(app.ids()).toEqual(['r1', 'r1']);
  });

  it('repeats it from a form opened again on the old sum', async () => {
    const app = moneyApp();
    const first = app.open();
    await first.press(40);
    await app.asked[0]?.lose();
    first.close();
    await app.open().press(40);
    expect(app.ids()).toEqual(['r1', 'r1']);
  });

  it('says whether the next press repeats a try, also in a form opened on the old sum', async () => {
    const app = moneyApp();
    const { form, press, close } = app.open();
    expect(form.current.known).toBe(false);
    await press(40);
    await app.asked[0]?.lose();
    expect(form.current.known).toBe(true);
    close();
    expect(app.open({ standing: 40 }).form.current.known).toBe(false);
    const again = app.open();
    expect(again.form.current.known).toBe(true);
    await again.press(40);
    await app.asked[1]?.answer({ amount: 40 });
    expect(again.form.current.known).toBe(false);
  });

  it('makes a new payment after each booked one, in a form opened on the new sum', async () => {
    const app = moneyApp();
    const first = app.open();
    await first.press(40);
    await app.asked[0]?.lose();
    first.close();
    const second = app.open({ standing: 40, fits: () => false });
    await second.press(60);
    await app.asked[1]?.answer({ amount: 40, replayed: true });
    await second.press(60);
    await app.asked[2]?.answer({ amount: 60, replayed: false });
    second.close();
    await app.open({ standing: 100 }).press(5);
    expect(app.ids()).toEqual(['r1', 'r1', 'r2', 'r3']);
  });

  it('sends nothing from a form opened while the first save is on its way', async () => {
    const app = moneyApp();
    const first = app.open();
    await first.press(40);
    first.close();
    const second = app.open();
    expect(second.form.current.saving).toBe(true);
    await second.press(40);
    expect(app.ids()).toEqual(['r1']);
  });

  it('keeps an id for each target: paying another one never repeats the lost id', async () => {
    const app = moneyApp();
    const { press, show } = app.open();
    await press(40);
    await app.asked[0]?.lose();
    show({ target: 'payment p2' });
    await press(70);
    show({ target: 'payment p1' });
    await press(40);
    expect(app.ids()).toEqual(['r1', 'r2', 'r1']);
  });

  it('repeats the lost id whatever is filled in by then, and knows all that went out with it', async () => {
    const app = moneyApp();
    const fits = ({ amount }: { amount: number }) => amount === 60;
    const { form, press } = app.open({ fits });
    await press(40);
    await app.asked[0]?.lose();
    await press(60);
    expect(app.ids()).toEqual(['r1', 'r1']);
    expect(form.current.last?.bookedBy).toEqual([{ amount: 40 }, { amount: 60 }]);
    await app.asked[1]?.answer({ amount: 40 });
    await press(60);
    expect(app.ids()).toEqual(['r1', 'r1', 'r2']);
    expect(form.current.last?.bookedBy).toEqual([{ amount: 60 }]);
  });

  it('two forms are open, the second one pays: it asks for the lost one before its own', async () => {
    const app = moneyApp();
    const fits = ({ amount }: { amount: number }) => amount === 60;
    const [first, second] = [app.open(), app.open({ fits })];
    await first.press(40);
    await app.asked[0]?.lose();
    await second.press(60);
    await app.asked[1]?.answer({ amount: 40, replayed: true });
    expect(first.form.current.finished).toBe(true);
    expect(second.form.current.finished).toBe(false);
    await second.press(60);
    expect(app.ids()).toEqual(['r1', 'r1', 'r2']);
  });

  it('a save found on its way and then lost is repeated, also after a look at another target', async () => {
    const app = moneyApp();
    const first = app.open();
    await first.press(40);
    first.close();
    const second = app.open();
    await app.asked[0]?.lose();
    second.show({ target: 'payment p2' });
    second.show({ target: 'payment p1', standing: 40 });
    await second.press(40);
    expect(app.ids()).toEqual(['r1', 'r1']);
  });
});
