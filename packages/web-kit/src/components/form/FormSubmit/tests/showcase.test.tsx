import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { FormSubmitShowcase } from '@ab/web-kit/components/form/FormSubmit/FormSubmit.showcase';

const A = t.account;

it('draws a footer save off until an edit, then busy, in each direction and theme', async () => {
  render(<FormSubmitShowcase />);
  for (const key of ['rtl-light', 'rtl-dark', 'ltr-light', 'ltr-dark']) {
    const frame = within(screen.getByRole('region', { name: key }));
    const save = frame.getByRole('button', { name: A.save });
    expect(save.hasAttribute('disabled')).toBe(true);
    expect(frame.getByRole('form', { name: A.name.title }).contains(save)).toBe(false);
  }
  const first = within(screen.getByRole('region', { name: 'rtl-light' }));
  fireEvent.change(first.getByLabelText(A.name.label), { target: { value: 'Ali' } });
  fireEvent.click(first.getByRole('button', { name: A.save }));
  expect(await first.findByRole('button', { name: A.saving })).toBeTruthy();
});
