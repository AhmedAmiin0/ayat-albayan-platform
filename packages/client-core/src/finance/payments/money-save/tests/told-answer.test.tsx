// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { moneyApp } from './money-form.fixture';

const BOOKED = { amount: 40 };

describe('useMoneySave: what the open form is told', () => {
  it('tells its form the answer once, with what was sent', async () => {
    const app = moneyApp();
    const { press, show, form, onAnswer } = app.open();
    await press(40);
    expect(form.current).toMatchObject({ saving: true, error: null });
    await app.asked[0]?.answer(BOOKED);
    show({ target: 'payment p2' });
    show({ target: 'payment p1' });
    expect(onAnswer.mock.calls).toEqual([[BOOKED, { amount: 40 }]]);
    expect(form.current).toMatchObject({ saving: false, last: { answer: BOOKED } });
  });

  it('tells a form opened meanwhile the answer to the save it found on its way', async () => {
    const app = moneyApp();
    const first = app.open();
    await first.press(40);
    first.close();
    const second = app.open();
    await app.asked[0]?.answer(BOOKED);
    expect(first.onAnswer).not.toHaveBeenCalled();
    expect(second.onAnswer.mock.calls).toEqual([[BOOKED, { amount: 40 }]]);
  });

  it('shows such a form why the save failed', async () => {
    const app = moneyApp();
    const first = app.open();
    await first.press(40);
    first.close();
    const second = app.open();
    await app.asked[0]?.lose();
    expect(second.form.current.error).toEqual(new TypeError('no answer'));
  });

  it('says nothing of an old save to a form opened after its answer', async () => {
    const app = moneyApp();
    const first = app.open();
    await first.press(40);
    await app.asked[0]?.lose();
    const second = app.open();
    expect(second.form.current).toMatchObject({ saving: false, error: null, last: undefined });
    await second.press(40);
    await app.asked[1]?.answer(BOOKED);
    expect(app.open().onAnswer).not.toHaveBeenCalled();
  });

  it('leaves a form alone that was open before another one sent its save', async () => {
    const app = moneyApp();
    const behind = app.open();
    const front = app.open();
    await front.press(40);
    expect(behind.form.current.saving).toBe(true);
    await app.asked[0]?.answer(BOOKED);
    expect(behind.onAnswer).not.toHaveBeenCalled();
    expect(behind.form.current).toMatchObject({ saving: false, last: undefined });
  });

  it('shows a refusal only on its own target, until it is cleared', async () => {
    const app = moneyApp();
    const { press, show, form } = app.open();
    await press(40);
    await app.asked[0]?.lose();
    show({ target: 'payment p2' });
    expect(form.current.error).toBeNull();
    show({ target: 'payment p1' });
    expect(form.current.error).toEqual(new TypeError('no answer'));
    await press();
    form.current.clear();
    show({});
    expect(form.current.error).toBeNull();
    await press(40);
    expect(app.ids()).toEqual(['r1', 'r1']);
  });

  it('tells a form that waits with a lost save when another form had it booked', async () => {
    const app = moneyApp();
    const behind = app.open();
    await behind.press(40);
    await app.asked[0]?.lose();
    const front = app.open();
    await front.press(40);
    await app.asked[1]?.answer(BOOKED);
    expect(behind.onAnswer.mock.calls).toEqual([[BOOKED, { amount: 40 }]]);
    expect(behind.form.current).toMatchObject({ error: null, last: { answer: BOOKED } });
    await behind.press(5);
    expect(app.ids()).toEqual(['r1', 'r1', 'r2']);
  });

  it('tells no answer twice, whatever else the form has shown and told meanwhile', async () => {
    const app = moneyApp();
    const { press, show, onAnswer } = app.open();
    await press(40);
    await app.asked[0]?.answer(BOOKED);
    show({ target: 'payment p2' });
    await press(70);
    await app.asked[1]?.answer({ amount: 70 });
    show({ target: 'payment p1' });
    expect(onAnswer.mock.calls.map(([, sent]) => sent)).toEqual([{ amount: 40 }, { amount: 70 }]);
  });
});
