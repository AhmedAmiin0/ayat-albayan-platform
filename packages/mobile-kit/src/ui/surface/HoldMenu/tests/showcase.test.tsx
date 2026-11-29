import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { HoldMenuShowcase } from '../HoldMenu.showcase';

const KEYS = ['incoming', 'ours', 'low', 'reader', 'ltr'];

test.each(KEYS)('the «%s» case opens from its button and a row closes it', async (key) => {
  await render(<HoldMenuShowcase />);
  expect(screen.queryByTestId(`showcase-${key}`)).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: key }));
  const menu = within(screen.getByTestId(`showcase-${key}`));
  await fireEvent.press(menu.getByRole('button', { name: t.inbox.copy.text }));
  expect(screen.queryByTestId(`showcase-${key}`)).toBeNull();
});

test('the reader case: reply shown but disabled; the backdrop closes it', async () => {
  await render(<HoldMenuShowcase />);
  await fireEvent.press(screen.getByRole('button', { name: 'reader' }));
  expect(screen.getByRole('button', { name: t.inbox.reply.action })).toBeDisabled();
  await fireEvent.press(screen.getByRole('button', { name: t.common.close }));
  expect(screen.queryByTestId('showcase-reader')).toBeNull();
});
