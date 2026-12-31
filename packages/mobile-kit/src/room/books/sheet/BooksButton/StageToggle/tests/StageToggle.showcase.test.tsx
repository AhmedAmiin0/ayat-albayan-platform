import { render, screen, within } from '@testing-library/react-native';
import { StyleSheet, useColorScheme } from 'react-native';
import { t } from '../../../../../../lib/i18n/i18n';
import { palette } from '../../../../../../theme';
import { StageToggleShowcase } from '../StageToggle.showcase';

jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: jest.fn(() => 'light'),
}));
const scheme = jest.mocked(useColorScheme);
const T = t.bookRoom.toggle;

test.each(['light', 'dark'] as const)(
  '%s: four states, both directions, two widths',
  async (is) => {
    scheme.mockReturnValue(is);
    await render(<StageToggleShowcase />);
    for (const direction of ['rtl', 'ltr'])
      for (const width of [360, 390]) {
        const frame = screen.getByTestId(`showcase-${direction}-${width}`);
        expect(StyleSheet.flatten(frame.props.style)).toMatchObject({ direction, width });
        for (const name of [T.hideBook, T.showBook, T.hideQuran, T.showQuran])
          expect(within(frame).getByRole('button', { name })).toBeTruthy();
        const words = within(frame).getByText(T.showBookShort);
        expect(palette[is]).toMatchObject({ ink: StyleSheet.flatten(words.props.style).color });
      }
  },
);
