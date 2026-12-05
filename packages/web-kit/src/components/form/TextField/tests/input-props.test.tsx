import { routeForm } from '@ab/client-core';
import { accountRoutes } from '@ab/shared';
import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { useAppForm } from '@ab/web-kit/lib/form/app-form';

const saved = () => Promise.resolve();

function DateForm() {
  const route = accountRoutes.updateProfile;
  const form = useAppForm(routeForm({ route, send: saved, defaultValues: { full_name: '' } }));
  return (
    <form.AppForm>
      <form.AppField name="full_name">
        {(f) => (
          <f.TextField
            type="date"
            min="2030-01-01"
            max="2030-12-31"
            placeholder="when"
            label="day"
          />
        )}
      </form.AppField>
    </form.AppForm>
  );
}

it('passes a date input its bounds and a placeholder', () => {
  render(<DateForm />);
  const day = screen.getByLabelText('day');
  expect(day.getAttribute('type')).toBe('date');
  expect(day.getAttribute('min')).toBe('2030-01-01');
  expect(day.getAttribute('max')).toBe('2030-12-31');
  expect(day.getAttribute('placeholder')).toBe('when');
});
