import { routeForm } from '@ab/client-core';
import { accountRoutes } from '@ab/shared';
import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useAppForm } from '@ab/web-kit/lib/form/app-form';

function BlockedForm({ blocked }: { blocked: boolean }) {
  const send = vi.fn(() => Promise.resolve());
  const route = accountRoutes.updateProfile;
  const form = useAppForm(routeForm({ route, send, defaultValues: { full_name: 'Huda' } }));
  return (
    <form.AppForm>
      <form.FormFrame submitLabel="save" blocked={blocked}>
        <span>fields</span>
      </form.FormFrame>
    </form.AppForm>
  );
}

const save = () => screen.getByRole<HTMLButtonElement>('button', { name: 'save' });

it('keeps its own save off while the form says it cannot be sent yet', () => {
  render(<BlockedForm blocked />);
  expect(save().disabled).toBe(true);
});

it('turns its save on once nothing blocks it', () => {
  render(<BlockedForm blocked={false} />);
  expect(save().disabled).toBe(false);
});
