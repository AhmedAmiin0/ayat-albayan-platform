import { fireEvent, screen, within } from '@testing-library/react';
import { t } from '@ab/web-kit';

export const F = t.users.form;
export const dialog = () => screen.getByRole('dialog', { name: t.users.create.title });
export const field = (label: string) => within(dialog()).getByLabelText(new RegExp(`^${label}`));
export const submit = () =>
  fireEvent.click(within(dialog()).getByRole('button', { name: t.users.create.submit }));

export function fillBasics(email = 'new@ab.co') {
  fireEvent.change(field(F.fullName), { target: { value: 'منى خالد' } });
  fireEvent.change(field(F.email), { target: { value: email } });
}
