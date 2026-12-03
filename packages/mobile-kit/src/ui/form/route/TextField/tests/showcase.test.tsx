import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { TextFieldShowcase } from '../TextField.showcase';

const A = t.account;

test('every case has its label; save shows each issue under its own field', async () => {
  await render(<TextFieldShowcase />);
  for (const label of [A.name.label, A.phone.label, A.currentPassword]) {
    expect(screen.getByLabelText(label)).toBeTruthy();
  }
  await fireEvent.press(screen.getByRole('button', { name: A.save }));
  expect(await screen.findByText(A.errors.name_too_short)).toBeTruthy();
  expect(screen.getByLabelText(A.name.label).props.accessibilityHint).toBe(A.errors.name_too_short);
});
