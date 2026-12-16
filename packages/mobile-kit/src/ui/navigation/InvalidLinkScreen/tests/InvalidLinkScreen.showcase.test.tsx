import { render, screen, within } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { InvalidLinkScreenShowcase } from '../InvalidLinkScreen.showcase';

jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(),
  WebBrowserResultType: { OPENED: 'opened' },
}));

const L = t.appLinks;

test('the showcase: the RTL screen and an LTR one, each with its two named buttons', async () => {
  await render(<InvalidLinkScreenShowcase />);
  expect(screen.getAllByRole('header', { name: L.invalidTitle })).toHaveLength(2);
  expect(screen.getAllByRole('button', { name: L.openInBrowser })).toHaveLength(2);
  expect(screen.getAllByRole('button', { name: L.home })).toHaveLength(2);
  expect(screen.getByTestId('showcase-ltr')).toHaveStyle({ direction: 'ltr' });
  const ltr = within(screen.getByTestId('showcase-ltr'));
  expect(ltr.getByRole('button', { name: L.home })).toBeOnTheScreen();
});
