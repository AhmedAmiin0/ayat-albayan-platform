// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { moneyApp } from './money-form.fixture';

/** 40 is lost, and another target is picked in the same form. */
async function lostAndLeft() {
  const app = moneyApp();
  const form = app.open();
  await form.press(40);
  await app.asked[0]?.lose();
  form.show({ target: 'payment p2' });
  return { ...app, ...form };
}

describe('useMoneySave: a target picked again in the same form', () => {
  it('on a sum that counts its lost payment: a second one of 40 is not called booked', async () => {
    const { show, press, ids, asked, form } = await lostAndLeft();
    show({ standing: 40 });
    await press(40);
    await asked[1]?.answer({ amount: 40, replayed: true });
    expect(form.current.last?.asked).toBe(false);
    await press(40);
    expect(ids()).toEqual(['r1', 'r1', 'r2']);
  });

  it('on the old sum: the lost payment goes out again, also once the sum moves', async () => {
    const { show, press, ids, asked, form } = await lostAndLeft();
    show({});
    show({ standing: 40 });
    await press(40);
    await asked[1]?.answer({ amount: 40, replayed: true });
    expect(ids()).toEqual(['r1', 'r1']);
    expect(form.current.last?.asked).toBe(false);
  });

  it('and left during that press: a form opened again does not call the second one booked', async () => {
    const { show, press, close, open, asked } = await lostAndLeft();
    show({ standing: 40 });
    await press(40);
    close();
    const again = open({ standing: 40 });
    await asked[1]?.answer({ amount: 40, replayed: true });
    expect(again.form.current.last?.asked).toBe(false);
  });

  it('and lost again: the form opened by then repeats it, and calls nothing booked', async () => {
    const { show, press, close, open, asked, ids } = await lostAndLeft();
    show({ standing: 40 });
    await press(40);
    close();
    const again = open({ standing: 40 });
    await asked[1]?.lose();
    await again.press(40);
    await asked[2]?.answer({ amount: 40, replayed: true });
    expect(ids()).toEqual(['r1', 'r1', 'r1']);
    expect(again.form.current.last?.asked).toBe(false);
  });

  it('while its payment is on its way: it is still told, and repeats it when it is lost', async () => {
    const { open, asked, ids } = moneyApp();
    const { press, show, form } = open();
    await press(40);
    show({ target: 'payment p2' });
    show({ standing: 40 });
    await asked[0]?.lose();
    expect(form.current.error).toEqual(new TypeError('no answer'));
    await press(40);
    expect(ids()).toEqual(['r1', 'r1']);
  });
});
