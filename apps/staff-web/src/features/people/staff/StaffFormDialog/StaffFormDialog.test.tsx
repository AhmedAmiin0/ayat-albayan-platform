import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mappedRouteForm } from '@ab/client-core';
import { staffEndingRoutes } from '@ab/shared';
import { ApiError, t, useAppForm } from '@ab/web-kit';
import { StaffFormDialog } from '.';

// A long form can be scrolled anywhere when it is sent; jsdom scrolls nothing, so it is watched.
const shown = vi.fn();
beforeEach(() => {
  Element.prototype.scrollIntoView = function scrolled(this: Element) {
    shown(this);
  };
});
afterEach(() => {
  shown.mockReset();
  Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
});

interface HostProps {
  send: () => Promise<void>;
  onClose?: () => void;
}
function Host({ send, onClose = vi.fn() }: HostProps) {
  const form = useAppForm(
    mappedRouteForm({
      route: staffEndingRoutes.end,
      defaultValues: { ended_on: '' },
      check: (v) =>
        v.ended_on === '' ? [{ path: 'ended_on', message: 'required', code: 'invalid_type' }] : [],
      toBody: (v) => ({ ...v, end_kind: 'other' as const, version: 1 }),
      send,
    }),
  );
  return (
    <StaffFormDialog form={form} title="end" onClose={onClose}>
      <p role="alert" />
      <form.AppField name="ended_on">{(f) => <f.TextField label="day" />}</form.AppField>
    </StaffFormDialog>
  );
}
const save = () => {
  const button = screen.getByRole('button', { name: t.common.save });
  button.focus();
  fireEvent.click(button);
};
const fill = () =>
  fireEvent.change(screen.getByLabelText('day'), { target: { value: '2026-12-31' } });
/** Sent and not answered; the returned function refuses it. */
async function sendWaiting(): Promise<() => void> {
  let refuse: (error: Error) => void = () => undefined;
  const send = vi.fn(() => new Promise<void>((_, reject) => (refuse = reject)));
  render(<Host send={send} />);
  fill();
  save();
  await waitFor(() => expect(send).toHaveBeenCalled());
  return () => refuse(new ApiError(409, { code: 'changed' }));
}

describe('a form that is refused', () => {
  it('goes to the first field that is wrong', async () => {
    render(<Host send={() => Promise.resolve()} />);
    save();
    const day = screen.getByLabelText('day');
    await waitFor(() => expect(document.activeElement).toBe(day));
    expect(shown).toHaveBeenCalledWith(day);
  });

  it('shows the line that says why, and leaves the focus on the button', async () => {
    render(<Host send={() => Promise.reject(new ApiError(409, { code: 'changed' }))} />);
    fill();
    save();
    const line = (await screen.findByText(t.hr.staff.errors.changed)).closest('[role="alert"]');
    await waitFor(() => expect(shown).toHaveBeenCalledWith(line));
    expect(document.activeElement).toBe(screen.getByRole('button', { name: t.common.save }));
  });

  it('gives the focus back to the button, which the browser took while it was off', async () => {
    const refuse = await sendWaiting();
    screen.getByRole('button', { name: t.common.saving }).blur();
    refuse();
    await screen.findByText(t.hr.staff.errors.changed);
    const button = screen.getByRole('button', { name: t.common.save });
    await waitFor(() => expect(document.activeElement).toBe(button));
  });

  it('leaves the focus where somebody put it meanwhile', async () => {
    const refuse = await sendWaiting();
    screen.getByLabelText('day').focus();
    refuse();
    await waitFor(() => expect(shown).toHaveBeenCalled());
    expect(document.activeElement).toBe(screen.getByLabelText('day'));
  });

  it('shows it again when the next try is refused too', async () => {
    render(<Host send={() => Promise.reject(new ApiError(409, { code: 'changed' }))} />);
    fill();
    save();
    await waitFor(() => expect(shown).toHaveBeenCalledTimes(1));
    save();
    await waitFor(() => expect(shown).toHaveBeenCalledTimes(2));
  });

  it('a form that is saved moves nothing', async () => {
    const send = vi.fn(() => Promise.resolve());
    render(<Host send={send} />);
    fill();
    save();
    await waitFor(() => expect(send).toHaveBeenCalled());
    expect(shown).not.toHaveBeenCalled();
  });
});

describe('a form on its way', () => {
  const cancel = () => screen.getByRole<HTMLButtonElement>('button', { name: t.common.cancel });
  const cross = () => screen.getByRole('button', { name: t.common.close });
  const waysOut = [cancel, cross].map((way) => () => fireEvent.click(way()));
  waysOut.push(() => fireEvent.keyDown(document, { key: 'Escape' }));

  it('cannot be closed, and can again once it is refused', async () => {
    const onClose = vi.fn();
    let refuse: (error: Error) => void = () => undefined;
    const send = vi.fn(() => new Promise<void>((_, reject) => (refuse = reject)));
    render(<Host send={send} onClose={onClose} />);
    fill();
    save();
    await waitFor(() => expect(send).toHaveBeenCalled());
    expect(cancel().disabled).toBe(true);
    waysOut.forEach((leave) => leave());
    expect(onClose).not.toHaveBeenCalled();
    refuse(new ApiError(409, { code: 'changed' }));
    await waitFor(() => expect(cancel().disabled).toBe(false));
    waysOut.forEach((leave) => leave());
    expect(onClose).toHaveBeenCalledTimes(3);
  });
});
