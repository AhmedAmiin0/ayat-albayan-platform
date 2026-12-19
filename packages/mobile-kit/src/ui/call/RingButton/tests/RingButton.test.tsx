import type { RingButtonView } from '@ab/client-core';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { RingButton } from '../RingButton';

const B = t.lessonCall.button;
const ready: RingButtonView = {
  show: true,
  label: 'toStudent',
  enabled: true,
  status: null,
  hint: null,
};
const draw = async (view: Partial<RingButtonView> = {}, pending = false) => {
  const onPress = jest.fn();
  await render(
    <RingButton view={{ ...ready, ...view }} name="يوسف" onPress={onPress} pending={pending} />,
  );
  return onPress;
};
const theButton = () => screen.getByRole('button');

test.each([
  ['toStudent', B.toStudent],
  ['toTeacher', B.toTeacher],
  ['ringing', B.ringing],
  ['limit', B.limit],
] as const)('the %s face says its words', async (label, words) => {
  await draw({ label });
  expect(screen.getByText(words)).toBeTruthy();
});

test('a 44pt or larger button, named by its words and whom it rings', async () => {
  await draw();
  const button = screen.getByRole('button', { name: `${B.toStudent}${t.common.listSeparator}يوسف` });
  expect(StyleSheet.flatten(button.props.style).minHeight).toBeGreaterThanOrEqual(44);
});

test('one press rings once', async () => {
  const onPress = await draw();
  await fireEvent.press(theButton());
  expect(onPress).toHaveBeenCalledTimes(1);
});

test.each(['ringing', 'limit'] as const)('the %s face is off and a press does nothing', async (label) => {
  const onPress = await draw({ label, enabled: false });
  await fireEvent.press(theButton());
  expect(onPress).not.toHaveBeenCalled();
  expect(theButton().props.accessibilityState).toMatchObject({ disabled: true });
});

test('while the press is on its way the button is busy and takes no second press', async () => {
  const onPress = await draw({}, true);
  await fireEvent.press(theButton());
  expect(onPress).not.toHaveBeenCalled();
  expect(theButton().props.accessibilityState).toEqual({ disabled: true, busy: true });
});

test.each([
  ['declined', B.declined.replace('{name}', 'يوسف')],
  ['missed', B.missed],
  ['answered', B.answered],
] as const)('the last ring %s shows its line under the button', async (status, line) => {
  await draw({ status });
  expect(screen.getByText(line)).toBeTruthy();
});

test('no last ring: no line under the button', async () => {
  await draw();
  expect(screen.queryByTestId('ring-status')).toBeNull();
});

test.each([
  [{ key: 'left', n: 1 }, B.left.replace('{n}', '1')],
  [{ key: 'tomorrow', n: 3 }, B.tomorrow.replace('{n}', '3')],
] as const)('the help line under the button carries its count: %o', async (hint, line) => {
  await draw({ hint });
  expect(screen.getByTestId('ring-hint')).toHaveTextContent(line);
});

test('no help line without one (while it rings)', async () => {
  await draw({ label: 'ringing', enabled: false });
  expect(screen.queryByTestId('ring-hint')).toBeNull();
});

test('hidden when the server says the button does not show', async () => {
  await draw({ show: false });
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.toJSON()).toBeNull();
});
