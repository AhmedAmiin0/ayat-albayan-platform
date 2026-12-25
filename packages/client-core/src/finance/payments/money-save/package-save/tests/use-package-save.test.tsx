// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ASKED, LONGER, MADE, MADE_LONGER, packageApp, TODAY } from './package-form.fixture';

const lost = new TypeError('no answer');

beforeEach(() => vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${TODAY}T09:00:00Z`) }));
afterEach(() => vi.useRealTimers());

it('hands on the package that was made', async () => {
  const { form, onAnswer, press } = packageApp(MADE).open();
  expect(form.current.saved).toBeUndefined();
  await press();
  expect(form.current).toMatchObject({ saved: MADE, earlier: undefined });
  expect(onAnswer.mock.calls).toEqual([[MADE, ASKED]]);
});

it('a repeated save of the same package is that package', async () => {
  const app = packageApp('no answer', MADE);
  const { form, onAnswer, press } = app.open();
  await press();
  await press();
  expect(app.ids).toEqual(['r1', 'r1']);
  expect(form.current).toMatchObject({ saved: MADE, earlier: undefined });
  expect(onAnswer).toHaveBeenCalledOnce();
});

it('a package of today that the server starts after the current one is the one asked for', async () => {
  const later = { ...MADE, starts_on: '2027-01-04' };
  const { form, onAnswer, press } = packageApp('no answer', later).open();
  await press();
  await press();
  expect(form.current).toMatchObject({ saved: later, earlier: undefined });
  expect(onAnswer).toHaveBeenCalledOnce();
});

describe('a package that an earlier try made', () => {
  it('is named and not called saved; the next press makes the one that is wanted', async () => {
    const app = packageApp('no answer', MADE, MADE_LONGER);
    const { form, onAnswer, press } = app.open();
    await press();
    await press(LONGER);
    expect(app.ids).toEqual(['r1', 'r1']);
    expect(form.current).toMatchObject({ saved: undefined, earlier: MADE, error: null });
    expect(onAnswer).not.toHaveBeenCalled();
    await press(LONGER);
    expect(app.ids).toEqual(['r1', 'r1', 'r2']);
    expect(form.current).toMatchObject({ saved: MADE_LONGER, earlier: undefined });
    expect(onAnswer.mock.calls).toEqual([[MADE_LONGER, LONGER]]);
  });

  it('is named by a form opened later, which repeats the id whatever it asks for', async () => {
    const app = packageApp('no answer', MADE);
    const first = app.open();
    await first.press();
    first.close();
    const { form, onAnswer, press } = app.open();
    await press(LONGER);
    expect(app.ids).toEqual(['r1', 'r1']);
    expect(form.current).toMatchObject({ saved: undefined, earlier: MADE });
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it('is left alone by a later form that sees it: that one makes its own', async () => {
    const app = packageApp('no answer', MADE_LONGER);
    const first = app.open();
    await first.press();
    first.close();
    const { form, press } = app.open(MADE.id);
    await press(LONGER);
    expect(app.ids).toEqual(['r1', 'r2']);
    expect(form.current.saved).toEqual(MADE_LONGER);
  });

  it('is the one asked for after another student and back: the server refuses a twin', async () => {
    const app = packageApp('no answer', MADE);
    const { form, onAnswer, press, show } = app.open();
    await press();
    show({ target: 'package s2' });
    show({ target: 'package s1', standing: MADE.id });
    await press();
    expect(app.ids).toEqual(['r1', 'r1']);
    expect(form.current).toMatchObject({ saved: MADE, earlier: undefined });
    expect(onAnswer).toHaveBeenCalledOnce();
  });

  it('is named although it is what was asked for, when it has been paid since', async () => {
    const paid = { ...MADE, status: 'active' as const, paid: 180 };
    const { form, onAnswer, press } = packageApp('no answer', paid).open();
    await press();
    await press();
    expect(form.current).toMatchObject({ saved: undefined, earlier: paid });
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it('is known by its day, although a package from today may start later', async () => {
    const later = { ...MADE, starts_on: '2027-01-04' };
    const { form, press } = packageApp('no answer', later).open();
    await press({ ...ASKED, startsOn: '2027-01-04' });
    await press();
    expect(form.current).toMatchObject({ saved: undefined, earlier: later });
  });
});

describe('a package that is cancelled by now', () => {
  const cancelled = { ...MADE, status: 'cancelled' as const };

  it('is not what was asked for: the form makes a new one', async () => {
    const app = packageApp('no answer', cancelled, MADE_LONGER);
    const { form, onAnswer, press } = app.open();
    await press();
    expect(form.current.error).toEqual(lost);
    await press(LONGER);
    expect(app.ids).toEqual(['r1', 'r1', 'r2']);
    expect(form.current).toMatchObject({ saved: MADE_LONGER, earlier: undefined });
    expect(onAnswer.mock.calls).toEqual([[MADE_LONGER, LONGER]]);
  });

  it('is not called saved, not even while the new one is on its way', async () => {
    const { form, onAnswer, press } = packageApp(cancelled).open();
    await press();
    expect(form.current).toMatchObject({ saved: undefined, earlier: undefined, error: lost });
    expect(onAnswer).not.toHaveBeenCalled();
  });
});
