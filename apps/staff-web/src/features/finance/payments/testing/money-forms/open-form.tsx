import { QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { expect, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { pressedWheneverOn } from '@/test/pressed-whenever-on';
import { signedIn } from '@/test/signed-in';
import type { MoneyForm } from './money-forms.types';

export const settled = () =>
  act(async () => {
    for (let i = 0; i < 3; i += 1) await new Promise((drawn) => setTimeout(drawn, 0));
  });

/** The app with one form of it in use: its caches outlive every page that is left. */
export function moneyApp(form: MoneyForm) {
  const client = signedIn(...form.permissions);
  const dialog = () => within(screen.getByRole('dialog'));
  const button = (name: string) => dialog().getByRole<HTMLButtonElement>('button', { name });
  /** It can be sent, or it says that a save is on its way. */
  const ready = () => {
    const name = new RegExp(`^(${form.press}|${form.saving})$`);
    const submit = dialog().getByRole<HTMLButtonElement>('button', { name });
    return submit.textContent === form.saving || !submit.disabled;
  };
  const entry = () => dialog().getByRole<HTMLInputElement>('textbox', { name: form.entry });
  /** As quick as fingers are: nothing is drawn between two of them. */
  const press = (times = 1) =>
    act(async () => {
      const target = button(form.press);
      for (let i = 0; i < times; i += 1) fireEvent.click(target);
      await Promise.resolve();
    });
  const pressWheneverOn = () => pressedWheneverOn(button(form.press));
  const open = async () => {
    const page = <QueryClientProvider client={client}>{form.page()}</QueryClientProvider>;
    const { unmount } = render(page);
    await form.open();
    await vi.waitFor(() => expect(ready()).toBe(true));
    return { leave: unmount };
  };
  return {
    client,
    dialog,
    entry,
    open,
    press,
    pressWheneverOn,
    write: (value: string) => fireEvent.change(entry(), { target: { value } }),
    failed: () => vi.waitFor(() => expect(dialog().getAllByRole('alert')).not.toEqual([])),
    cancel: () => fireEvent.click(button(t.common.cancel)),
    /** Nothing can be sent or left while a save is on its way. */
    waits: () => button(form.saving).disabled && button(t.common.cancel).disabled,
    saved: () => screen.findByText(form.saved),
    found: () => screen.findByText(form.found),
    /** The browser's tab is hidden and shown again. */
    comeBack: async () => {
      window.dispatchEvent(new Event('visibilitychange'));
      await settled();
    },
    readAgain: () => act(() => client.refetchQueries()),
  };
}
