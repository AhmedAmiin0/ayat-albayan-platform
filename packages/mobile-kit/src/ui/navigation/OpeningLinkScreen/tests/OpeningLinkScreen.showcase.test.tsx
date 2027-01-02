import { render, screen, within } from '@testing-library/react-native';
import { useColorScheme } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { palette } from '../../../../theme';
import { OpeningLinkScreenShowcase } from '../OpeningLinkScreen.showcase';

jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: jest.fn(() => 'light'),
}));
const scheme = jest.mocked(useColorScheme);

test('the showcase: a lesson in RTL and a meeting in LTR, each with its way home', async () => {
  await render(<OpeningLinkScreenShowcase />);
  expect(screen.getByText(t.appLinks.openingLesson)).toBeOnTheScreen();
  const ltr = within(screen.getByTestId('showcase-ltr'));
  expect(ltr.getByText(t.appLinks.openingMeeting)).toBeOnTheScreen();
  expect(screen.getAllByRole('button', { name: t.appLinks.home })).toHaveLength(2);
});

test.each(['light', 'dark'] as const)('%s: the words in that scheme’s second ink', async (name) => {
  scheme.mockReturnValue(name);
  await render(<OpeningLinkScreenShowcase />);
  expect(screen.getByText(t.appLinks.openingLesson)).toHaveStyle({ color: palette[name].ink2 });
});
