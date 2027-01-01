// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { moneyApp } from './money-form.fixture';

const BOOKED = { amount: 40 };

describe('useMoneySave: a form whose save was answered as asked is finished', () => {
  it('ends its own stay alone: another target can be paid, and a form opened anew', async () => {
    const app = moneyApp();
    const { form, press, show, close } = app.open();
    await press(40);
    await app.asked[0]?.answer(BOOKED);
    expect(form.current).toMatchObject({ saving: false, finished: true });
    await press(40);
    show({ target: 'payment p2' });
    expect(form.current.finished).toBe(false);
    await press(70);
    close();
    await app.open({ standing: 40 }).press(5);
    expect(app.asked.map(({ id, amount }) => [id, amount])).toEqual([
      ['r1', 40],
      ['r2', 70],
      ['r3', 5],
    ]);
  });

  it('a form that was told of another booking goes on', async () => {
    const app = moneyApp();
    const { form, press } = app.open({ fits: () => false });
    await press(60);
    await app.asked[0]?.answer(BOOKED);
    expect(form.current).toMatchObject({ saving: false, finished: false, earlier: BOOKED });
    await press(60);
    expect(app.ids()).toEqual(['r1', 'r2']);
  });

  it('a form that found the save on its way is finished by its answer too', async () => {
    const app = moneyApp();
    const first = app.open();
    await first.press(40);
    first.close();
    const second = app.open();
    await app.asked[0]?.answer(BOOKED);
    expect(second.form.current.finished).toBe(true);
    await second.press(40);
    expect(app.ids()).toEqual(['r1']);
  });
});
