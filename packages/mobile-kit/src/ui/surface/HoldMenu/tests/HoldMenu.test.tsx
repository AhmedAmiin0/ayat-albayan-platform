import { palette } from '@ab/catalog';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { AccessibilityInfo, StyleSheet, Text } from 'react-native';
import * as RN from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { HoldMenu } from '../HoldMenu';
import { HoldMenuItem } from '../HoldMenuItem';

const scheme = jest.spyOn(RN, 'useColorScheme');
const still = jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled');
const tick = jest.spyOn(Haptics, 'selectionAsync');
const onClose = jest.fn();
const onReply = jest.fn();

beforeEach(() => {
  scheme.mockReturnValue('light');
  still.mockResolvedValue(false);
  tick.mockReset().mockResolvedValue(undefined);
  onClose.mockReset();
  onReply.mockReset();
});

function draw(open = true) {
  return render(
    <HoldMenu
      open={open}
      onClose={onClose}
      label="menu"
      testID="hold"
      at={300}
      side="end"
      reactions={<Text>reactions</Text>}
      preview={<Text>preview</Text>}
    >
      <HoldMenuItem label="reply" onPress={onReply} />
      <HoldMenuItem label="delete" tone="danger" onPress={jest.fn()} />
    </HoldMenu>,
  );
}

test('closed: nothing is drawn', async () => {
  await draw(false);
  expect(screen.queryByTestId('hold')).toBeNull();
});

test('a named menu of rows, the reaction row and the held copy above it, no cancel row', async () => {
  await draw();
  const menu = screen.getByTestId('hold');
  expect(menu.props).toMatchObject({ accessibilityRole: 'menu', accessibilityLabel: 'menu' });
  expect(
    within(menu)
      .getAllByRole('button')
      .map((b) => b.props.accessibilityLabel),
  ).toEqual(['reply', 'delete']);
  expect(screen.getByText('reactions')).toBeTruthy();
  expect(screen.getByText('preview')).toBeTruthy();
  expect(within(menu).queryByText(t.common.cancel)).toBeNull();
});

test('a row runs its own action and leaves closing to the caller', async () => {
  await draw();
  await fireEvent.press(screen.getByRole('button', { name: 'reply' }));
  expect(onReply).toHaveBeenCalledTimes(1);
  expect(onClose).not.toHaveBeenCalled();
});

test('the backdrop (tap or swipe), Android back and a screen reader escape close it', async () => {
  await draw();
  await fireEvent.press(screen.getByRole('button', { name: t.common.close }));
  await fireEvent(screen.getByRole('button', { name: t.common.close }), 'pressOut');
  await fireEvent(screen.getByTestId('hold'), 'accessibilityEscape');
  await fireEvent(screen.getByTestId('hold-modal'), 'requestClose');
  expect(onClose.mock.calls.length).toBeGreaterThanOrEqual(4);
  expect(onReply).not.toHaveBeenCalled();
});

test('a haptic tick as it shows; a phone without one stays silent', async () => {
  await draw();
  await fireEvent(screen.getByTestId('hold-modal'), 'show');
  await waitFor(() => expect(tick).toHaveBeenCalledTimes(1));
  tick.mockRejectedValueOnce(new Error('no vibrator'));
  await fireEvent(screen.getByTestId('hold-modal'), 'show');
  await waitFor(() => expect(tick).toHaveBeenCalledTimes(2));
});

test('light: the raised card and the scrim come from the theme tokens', async () => {
  await draw();
  expect(screen.getByTestId('hold')).toHaveStyle({ backgroundColor: palette.light.raised });
  const scrim = screen.getByRole('button', { name: t.common.close });
  expect(StyleSheet.flatten(scrim.props.style).backgroundColor).toBe(palette.light.scrim);
});

test('dark: the dark tokens', async () => {
  scheme.mockReturnValue('dark');
  await draw();
  expect(screen.getByTestId('hold')).toHaveStyle({ backgroundColor: palette.dark.raised });
  const scrim = screen.getByRole('button', { name: t.common.close });
  expect(StyleSheet.flatten(scrim.props.style).backgroundColor).toBe(palette.dark.scrim);
});

test('it fades in by default', async () => {
  await draw();
  expect(screen.getByTestId('hold-modal').props.animationType).toBe('fade');
});

test('Reduce Motion: it opens still', async () => {
  still.mockResolvedValue(true);
  await draw();
  await waitFor(() => expect(screen.getByTestId('hold-modal').props.animationType).toBe('none'));
});
