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

const FRAMES = [
  ['rtl', 360],
  ['rtl', 390],
  ['ltr', 360],
  ['ltr', 390],
] as const;

test.each(['light', 'dark'] as const)('%s: four states, both directions, two widths', async (is) => {
  scheme.mockReturnValue(is);
  await render(<StageToggleShowcase />);
  FRAMES.forEach(([direction, width]) => {
    const frame = screen.getByTestId(`showcase-${direction}-${width}`);
    expect(StyleSheet.flatten(frame.props.style)).toMatchObject({ direction, width });
    const names = within(frame)
      .getAllByRole('button')
      .map((b) => b.props.accessibilityLabel);
    expect(names).toEqual([T.hideBook, T.showBook, T.hideQuran, T.showQuran]);
    const words = within(frame).getByText(T.showBookShort);
    expect(palette[is]).toMatchObject({ ink: StyleSheet.flatten(words.props.style).color });
  });
});
