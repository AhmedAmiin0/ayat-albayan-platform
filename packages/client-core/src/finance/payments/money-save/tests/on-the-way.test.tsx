// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { moneyApp } from './money-form.fixture';

it('is what was sent, of its own target, while the save has no answer', async () => {
  const app = moneyApp();
  expect(app.onTheWay()).toBeUndefined();
  const form = app.open();
  await form.press(40);
  form.close();
  expect(app.onTheWay()).toEqual({ amount: 40 });
  expect(app.onTheWay('payment p2')).toBeUndefined();
  await app.asked[0]?.answer({ amount: 40 });
  expect(app.onTheWay()).toBeUndefined();
});

it('is nothing once the answer is lost', async () => {
  const app = moneyApp();
  await app.open().press(40);
  await app.asked[0]?.lose();
  expect(app.onTheWay()).toBeUndefined();
});
