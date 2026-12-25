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

function Host({ send }: { send: () => Promise<void> }) {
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
    <StaffFormDialog form={form} title="end" onClose={vi.fn()}>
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
    const line = await screen.findByRole('alert');
    await waitFor(() => expect(shown).toHaveBeenCalledWith(line));
    expect(document.activeElement).toBe(screen.getByRole('button', { name: t.common.save }));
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
