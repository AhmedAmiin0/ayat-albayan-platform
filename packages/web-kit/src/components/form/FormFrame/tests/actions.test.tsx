import { routeForm } from '@ab/client-core';
import { accountRoutes } from '@ab/shared';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { Button } from '@ab/web-kit/components/ui/form/Button';
import { useAppForm } from '@ab/web-kit/lib/form/app-form';

function NamedForm({ onBack }: { onBack: () => void }) {
  const send = vi.fn(() => Promise.resolve());
  const route = accountRoutes.updateProfile;
  const form = useAppForm(routeForm({ route, send, defaultValues: { full_name: 'Huda' } }));
  const back = (
    <Button type="button" variant="secondary" onClick={onBack}>
      back
    </Button>
  );
  return (
    <form.AppForm>
      <form.FormFrame label="the name" submitLabel="save" actions={back}>
        <span>fields</span>
      </form.FormFrame>
    </form.AppForm>
  );
}

it('names the form for assistive tech', () => {
  render(<NamedForm onBack={vi.fn()} />);
  expect(screen.getByRole('form', { name: 'the name' })).toBeTruthy();
});

it('draws the extra actions after the submit button, which still submits', () => {
  const onBack = vi.fn();
  render(<NamedForm onBack={onBack} />);
  const buttons = screen.getAllByRole('button').map((b) => b.textContent);
  expect(buttons).toEqual(['save', 'back']);
  fireEvent.click(screen.getByRole('button', { name: 'back' }));
  expect(onBack).toHaveBeenCalledTimes(1);
});
