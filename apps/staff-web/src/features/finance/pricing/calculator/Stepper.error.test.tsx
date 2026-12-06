import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { Stepper } from './Stepper';

it('shows its error under the field and marks the value invalid', () => {
  render(
    <Stepper
      label={t.salesMoney.usedBefore}
      value={2}
      min={0}
      max={7}
      onChange={vi.fn()}
      typed={false}
      error={t.salesMoney.usedBeforeEdit.errors.used_before_too_many}
    />,
  );
  expect(screen.getByText(t.salesMoney.usedBeforeEdit.errors.used_before_too_many)).toBeTruthy();
  const value = screen.getByLabelText(t.salesMoney.usedBefore, { selector: 'output' });
  expect(value.getAttribute('aria-invalid')).toBe('true');
});
