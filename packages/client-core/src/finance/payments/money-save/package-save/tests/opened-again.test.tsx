// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AskedPackage } from '..';
import { ASKED, LONGER, MADE, MADE_LONGER, packageApp, TODAY } from './package-form.fixture';

beforeEach(() => vi.useFakeTimers({ toFake: ['Date'], now: new Date(`${TODAY}T09:00:00Z`) }));
afterEach(() => vi.useRealTimers());

describe('a form whose picks change while its own save is on its way', () => {
  const changedTo = async (entered: AskedPackage) => {
    const wire = { answer: (): void => undefined };
    const onItsWay = new Promise<typeof MADE>((resolve) => (wire.answer = () => resolve(MADE)));
    const { form, onAnswer, press, enter, settle } = packageApp(onItsWay).open();
    await press();
    await settle(() => enter(entered));
    await settle(() => wire.answer());
    return { form, onAnswer };
  };

  it('names the package that was made, and does not call the other one saved', async () => {
    const { form, onAnswer } = await changedTo(LONGER);
    expect(form.current).toMatchObject({ saved: undefined, earlier: MADE });
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it('another price on screen by then is no other pick', async () => {
    const { form, onAnswer } = await changedTo({ ...ASKED, expectedPrice: 190 });
    expect(form.current).toMatchObject({ saved: MADE, earlier: undefined });
    expect(onAnswer).toHaveBeenCalledOnce();
  });
});

describe('a form opened while an earlier save is still on its way', () => {
  const openedAgain = async (entered: AskedPackage | null, made = MADE) => {
    const wire = { answer: (_made: typeof MADE): void => undefined };
    const onItsWay = new Promise<typeof MADE>((resolve) => (wire.answer = resolve));
    const app = packageApp(onItsWay, MADE_LONGER);
    const first = app.open();
    await first.press();
    first.close();
    const { form, onAnswer, settle } = app.open('', entered);
    expect(form.current.saving).toBe(true);
    await settle(() => wire.answer(made));
    return { ids: app.ids, form, onAnswer };
  };

  it('names that package when something else is picked by then, and calls nothing saved', async () => {
    const { ids, form, onAnswer } = await openedAgain(LONGER);
    expect(form.current).toMatchObject({ saving: false, saved: undefined, earlier: MADE });
    expect(onAnswer).not.toHaveBeenCalled();
    expect(ids).toEqual(['r1']);
  });

  it('makes no package of its own in place of a cancelled one that is not what is picked', async () => {
    const cancelled = { ...MADE, status: 'cancelled' as const };
    const { ids, form, onAnswer } = await openedAgain(LONGER, cancelled);
    expect(form.current).toMatchObject({ saving: false, saved: undefined, earlier: undefined });
    expect(onAnswer).not.toHaveBeenCalled();
    expect(ids).toEqual(['r1']);
  });

  it('takes that package for its own when the same is picked', async () => {
    const { form, onAnswer } = await openedAgain(ASKED);
    expect(form.current).toMatchObject({ saved: MADE, earlier: undefined });
    expect(onAnswer).toHaveBeenCalledOnce();
  });

  it('names that package while the form is not filled in', async () => {
    const { form, onAnswer } = await openedAgain(null);
    expect(form.current).toMatchObject({ saved: undefined, earlier: MADE });
    expect(onAnswer).not.toHaveBeenCalled();
  });
});
