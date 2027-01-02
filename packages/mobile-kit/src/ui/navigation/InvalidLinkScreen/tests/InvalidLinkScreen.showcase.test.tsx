import { render, screen, within } from '@testing-library/react-native';
import { useColorScheme } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { palette } from '../../../../theme';
import { InvalidLinkScreenShowcase } from '../InvalidLinkScreen.showcase';

jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(),
  WebBrowserResultType: { OPENED: 'opened' },
}));
jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: jest.fn(() => 'light'),
}));

const L = t.appLinks;
const scheme = jest.mocked(useColorScheme);

test('the showcase: RTL, LTR, another account and no answer, each with its named buttons', async () => {
  await render(<InvalidLinkScreenShowcase />);
  expect(screen.getAllByRole('header', { name: L.invalidTitle })).toHaveLength(4);
  expect(screen.getAllByRole('button', { name: L.openInBrowser })).toHaveLength(4);
  expect(screen.getAllByRole('button', { name: L.home })).toHaveLength(4);
  expect(screen.getByTestId('showcase-ltr')).toHaveStyle({ direction: 'ltr' });
  const ltr = within(screen.getByTestId('showcase-ltr'));
  expect(ltr.getByRole('button', { name: L.home })).toBeOnTheScreen();
  const wrong = within(screen.getByTestId('showcase-wrong-account'));
  expect(wrong.getByText(L.wrongAccountBody)).toBeOnTheScreen();
  expect(wrong.getByRole('button', { name: L.signOut })).toBeOnTheScreen();
  const again = within(screen.getByTestId('showcase-try-again'));
  expect(again.getByRole('button', { name: t.mobile.retry })).toBeOnTheScreen();
});

test.each(['light', 'dark'] as const)(
  '%s: the screen sits on that scheme’s margin',
  async (name) => {
    scheme.mockReturnValue(name);
    await render(<InvalidLinkScreenShowcase />);
    screen.getAllByTestId('invalid-link-screen').forEach((frame) => {
      expect(frame).toHaveStyle({ backgroundColor: palette[name].margin });
    });
  },
);
