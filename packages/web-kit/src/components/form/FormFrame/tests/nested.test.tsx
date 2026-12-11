import { routeForm } from '@ab/client-core';
import { accountRoutes } from '@ab/shared';
import { fireEvent, render, screen } from '@testing-library/react';
import { createPortal } from 'react-dom';
import { expect, it, vi } from 'vitest';
import { useAppForm } from '@ab/web-kit/lib/form/app-form';

function PortalForm({ send }: { send: () => Promise<unknown> }) {
  const route = accountRoutes.updateProfile;
  const form = useAppForm(routeForm({ route, send, defaultValues: { full_name: 'Huda' } }));
  return createPortal(
    <form.AppForm>
      <form.FormFrame submitLabel="inner save">
        <span>fields</span>
      </form.FormFrame>
    </form.AppForm>,
    document.body,
  );
}

it('a frame drawn in a dialog never submits the form around it', async () => {
  const outer = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
  const send = vi.fn(() => Promise.resolve());
  render(
    <form onSubmit={outer}>
      <PortalForm send={send} />
    </form>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'inner save' }));
  await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1));
  expect(outer).not.toHaveBeenCalled();
});
