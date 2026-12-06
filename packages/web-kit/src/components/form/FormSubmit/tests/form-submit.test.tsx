import { routeForm } from '@ab/client-core';
import { accountRoutes } from '@ab/shared';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useAppForm } from '@ab/web-kit/lib/form/app-form';

type Send = (body: { full_name?: string }) => Promise<unknown>;

/** A frame with no button of its own and its submit drawn after it, as in a dialog footer. */
function FooterForm({ send }: { send: Send }) {
  const route = accountRoutes.updateProfile;
  const form = useAppForm(routeForm({ route, send, defaultValues: { full_name: 'Huda' } }));
  return (
    <form.AppForm>
      <form.FormFrame id="footer-form" label="footer">
        <form.AppField name="full_name">{(f) => <f.TextField label="name" />}</form.AppField>
      </form.FormFrame>
      <footer>
        <form.FormSubmit form="footer-form" label="save" busyLabel="saving" changesOnly />
      </footer>
    </form.AppForm>
  );
}

const save = () => screen.getByRole('button', { name: 'save' });

it('draws no button inside a frame with no submit label', () => {
  render(<FooterForm send={vi.fn<Send>()} />);
  const frame = screen.getByRole('form', { name: 'footer' });
  expect(frame.id).toBe('footer-form');
  expect(frame.querySelector('button')).toBeNull();
});

it('submits the frame it names from outside it, with the parsed body', async () => {
  const send = vi.fn<Send>().mockResolvedValue(undefined);
  render(<FooterForm send={send} />);
  expect(save().getAttribute('form')).toBe('footer-form');
  fireEvent.change(screen.getByLabelText('name'), { target: { value: ' Ali ' } });
  fireEvent.click(save());
  await waitFor(() => expect(send).toHaveBeenCalledWith({ full_name: 'Ali' }));
});

it('stays off while unchanged, then busy with its pending label', async () => {
  render(<FooterForm send={vi.fn<Send>(() => new Promise(() => undefined))} />);
  expect(save().hasAttribute('disabled')).toBe(true);
  fireEvent.change(screen.getByLabelText('name'), { target: { value: 'Ali' } });
  fireEvent.click(save());
  const busy = await screen.findByRole('button', { name: 'saving' });
  expect(busy.hasAttribute('disabled')).toBe(true);
  expect(busy.getAttribute('aria-busy')).toBe('true');
});

it('stays off while the form says it cannot be sent yet', () => {
  function Blocked() {
    const route = accountRoutes.updateProfile;
    const send = vi.fn<Send>();
    const form = useAppForm(routeForm({ route, send, defaultValues: { full_name: 'Huda' } }));
    return (
      <form.AppForm>
        <form.FormSubmit form="x" label="save" blocked />
      </form.AppForm>
    );
  }
  render(<Blocked />);
  expect(save().hasAttribute('disabled')).toBe(true);
});
