import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { FormFrameShowcase } from '../FormFrame.showcase';

const A = t.account;
const buttons = () => screen.getAllByRole('button', { name: `${A.save} — ${A.name.title}` });
function nth<T>(list: readonly T[], i: number): T {
  const item = list.at(i);
  if (item === undefined) throw new Error(`no item ${i}`);
  return item;
}

test('the unchanged frame is off; the others refuse with the no-answer line', async () => {
  await render(<FormFrameShowcase />);
  expect(nth(buttons(), 0)).toBeDisabled();
  await fireEvent.press(nth(buttons(), 1));
  expect(await screen.findByRole('alert')).toHaveTextContent(t.common.noAnswer);
});

test('an edit turns the first frame on, and its save stays busy', async () => {
  await render(<FormFrameShowcase />);
  await fireEvent.changeText(nth(screen.getAllByLabelText(A.name.label), 0), 'Huda S.');
  await fireEvent.press(nth(buttons(), 0));
  expect(await screen.findByText(A.saving)).toBeTruthy();
  expect(nth(buttons(), 0)).toBeBusy();
});
