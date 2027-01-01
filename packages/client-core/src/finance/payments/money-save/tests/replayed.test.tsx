// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { moneyApp } from './money-form.fixture';

const fits = (booked: { amount: number }, sent: { input: { amount: number } }) =>
  booked.amount === sent.input.amount;

/** 40 went out without an answer and its form was closed; then the paid sum moved to `standing`. */
async function openedAfterALoss(standing: number) {
  const app = moneyApp();
  const first = app.open({ fits });
  await first.press(40);
  await app.asked[0]?.lose();
  first.close();
  return { ...app, ...app.open({ fits, standing }) };
}

describe('useMoneySave: the server says whether an earlier send booked the payment', () => {
  it('this press booked it, though somebody else had paid: it is recorded, and finished', async () => {
    const { press, asked, form, onAnswer } = await openedAfterALoss(70);
    await press(40);
    await asked[1]?.answer({ amount: 40, replayed: false });
    expect(form.current).toMatchObject({ finished: true, earlier: undefined });
    expect(onAnswer).toHaveBeenCalledTimes(1);
  });

  it('an earlier send booked it and the sum had moved: it is an earlier one', async () => {
    const { press, asked, form, ids } = await openedAfterALoss(40);
    await press(40);
    await asked[1]?.answer({ amount: 40, replayed: true });
    expect(form.current).toMatchObject({ finished: false, earlier: { amount: 40 } });
    await press(40);
    expect(ids()).toEqual(['r1', 'r1', 'r2']);
  });

  it('an earlier send booked it on the sum that is still shown: that may be refunded since', async () => {
    const { press, asked, form, onAnswer, ids } = await openedAfterALoss(0);
    await press(40);
    await asked[1]?.answer({ amount: 40, replayed: true });
    expect(form.current).toMatchObject({ finished: false, earlier: { amount: 40 } });
    expect(onAnswer).toHaveBeenCalledTimes(1);
    await press(40);
    await asked[2]?.answer({ amount: 40, replayed: false });
    expect(ids()).toEqual(['r1', 'r1', 'r2']);
    expect(form.current).toMatchObject({ finished: true, earlier: undefined });
  });

  it.each([
    [40, 60, true],
    [60, 40, false],
  ])('%s stands in the form with the answer, %s after it', async (entered, after, same) => {
    const enters = (amount: number) => (booked: { amount: number }) => booked.amount === amount;
    const { press, asked, form, show } = await openedAfterALoss(0);
    show({ fits, mayBeThis: enters(entered) });
    await press(40);
    await asked[1]?.answer({ amount: 40, replayed: true });
    show({ fits, mayBeThis: enters(after) });
    expect(form.current.last?.mayBeThis).toBe(same);
  });

  it('tells the server whether the form knew of the try that it repeats', async () => {
    const { press, asked } = await openedAfterALoss(0);
    await press(40);
    const again = moneyApp();
    const own = again.open({ fits });
    await own.press(40);
    await again.asked[0]?.lose();
    await own.press(40);
    expect(asked.map(({ inDoubt }) => inDoubt)).toEqual([false, true]);
    expect(again.asked.map(({ inDoubt }) => inDoubt)).toEqual([false, false]);
  });

  it('this press booked it on the sum that is still shown: it is recorded', async () => {
    const { press, asked, form } = await openedAfterALoss(0);
    await press(40);
    await asked[1]?.answer({ amount: 40, replayed: false });
    expect(form.current).toMatchObject({ finished: true, earlier: undefined });
  });

  it('a form that waited for the send hears of its booking as its own', async () => {
    const app = moneyApp();
    const first = app.open({ fits });
    await first.press(40);
    first.close();
    const { press, form } = app.open({ fits });
    await app.asked[0]?.lose();
    await press(40);
    await app.asked[1]?.answer({ amount: 40, replayed: true });
    expect(form.current).toMatchObject({ finished: true, earlier: undefined });
  });

  it('an earlier send booked another amount: it is an earlier one', async () => {
    const { press, asked, form } = await openedAfterALoss(0);
    await press(60);
    await asked[1]?.answer({ amount: 40, replayed: true });
    expect(form.current).toMatchObject({ finished: false, earlier: { amount: 40 } });
  });

  it('this press booked what it sent, whatever is entered by then', async () => {
    const app = moneyApp();
    const { press, form } = app.open({ fits: () => false });
    await press(40);
    await app.asked[0]?.answer({ amount: 40, replayed: false });
    expect(form.current).toMatchObject({ finished: true, earlier: undefined });
  });

  it('an older server says nothing: a moved sum alone makes no earlier payment of it', async () => {
    const { press, asked, form } = await openedAfterALoss(40);
    await press(40);
    await asked[1]?.answer({ amount: 40 });
    expect(form.current).toMatchObject({ finished: true, earlier: undefined });
  });

  it('the first request arrives only after the press of a later form: both carry one id', async () => {
    const { press, ids } = await openedAfterALoss(70);
    await press(40);
    expect(ids()).toEqual(['r1', 'r1']);
  });
});

describe('useMoneySave: what may have booked an answered payment', () => {
  it.each([
    ['an earlier send', true, [{ amount: 40 }]],
    ['this send', false, [{ amount: 60 }]],
    ['one of them, when an older server says nothing', undefined, [{ amount: 40 }, { amount: 60 }]],
  ])('is %s', async (_who, replayed, bookedBy) => {
    const { press, asked, form } = await openedAfterALoss(0);
    await press(60);
    const said = replayed === undefined ? {} : { replayed };
    await asked[1]?.answer({ amount: 40, ...said });
    expect(form.current.last?.bookedBy).toEqual(bookedBy);
  });

  it('is the send itself, when its own earlier one is not known any more', async () => {
    const app = moneyApp();
    const { press, form } = app.open();
    await press(40);
    await app.asked[0]?.answer({ amount: 40, replayed: true });
    expect(form.current.last?.bookedBy).toEqual([{ amount: 40 }]);
  });
});
