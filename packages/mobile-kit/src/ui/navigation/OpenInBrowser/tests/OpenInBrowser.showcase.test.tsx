import { render, screen, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { shape } from '../../../../theme';
import { OpenInBrowserShowcase } from '../OpenInBrowser.showcase';

test('the showcase: its three weights in RTL, one in LTR, each a named 44 pt button', async () => {
  await render(<OpenInBrowserShowcase />);
  const name = { name: t.appLinks.openInBrowser };
  const buttons = screen.getAllByRole('button', name);
  expect(buttons).toHaveLength(4);
  buttons.forEach((button) => {
    const { minHeight } = StyleSheet.flatten(button.props.style);
    expect(Number(minHeight)).toBeGreaterThanOrEqual(shape.control.touch);
  });
  const ltr = screen.getByTestId('showcase-ltr');
  expect(ltr).toHaveStyle({ direction: 'ltr' });
  expect(within(ltr).getByRole('button', name)).toBeOnTheScreen();
});
