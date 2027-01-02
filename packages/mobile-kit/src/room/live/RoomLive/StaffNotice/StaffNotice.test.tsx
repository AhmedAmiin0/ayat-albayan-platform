import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { palette, shape } from '../../../../theme';
import { StaffNotice } from './StaffNotice';

const M = t.classroom.mute;
const light = palette.light;

const draw = (closed: { mutedByStaff: boolean; camByStaff: boolean }) => {
  const closeStaffNotice = jest.fn();
  return render(<StaffNotice controls={{ ...closed, closeStaffNotice }} />).then(
    () => closeStaffNotice,
  );
};
/** The dark box with the words, as wide as the pictures under it. */
const box = () => screen.getByTestId('staff-notice');
const styleOf = (node: ReturnType<typeof box>): ViewStyle =>
  StyleSheet.flatten(node.props.style as StyleProp<ViewStyle>);

test('nothing closed: nothing shows', async () => {
  await draw({ mutedByStaff: false, camByStaff: false });
  expect(screen.queryByTestId('staff-notice')).toBeNull();
});

test('the camera closed: the cross stands inside the notice, in its ink, and puts it away', async () => {
  const closed = await draw({ mutedByStaff: false, camByStaff: true });
  expect(styleOf(box())).toMatchObject({ backgroundColor: light.inverse });
  expect(within(box()).getByText(new RegExp(M.camByStaff))).toBeTruthy();
  const cross = within(box()).getByRole('button', { name: t.common.close });
  expect(styleOf(cross)).toMatchObject({ width: shape.control.touch, height: shape.control.touch });
  const [line] = cross.queryAll((part) => Boolean(part.props.stroke));
  expect(line?.props.stroke).toBe(light.onInverse);
  await fireEvent.press(cross);
  expect(closed).toHaveBeenCalledTimes(1);
});

test('large text: it takes 30 % of the room at most, its words scroll and the cross stays', async () => {
  await draw({ mutedByStaff: false, camByStaff: true });
  expect(styleOf(box())).toMatchObject({ maxHeight: '30%' });
  const words = within(screen.getByTestId('staff-notice-scroll'));
  expect(words.getByText(new RegExp(M.camByStaff))).toHaveStyle({ color: light.onInverse });
  expect(words.queryByRole('button')).toBeNull();
});

test('the microphone closed too: the same box, with no cross', async () => {
  await draw({ mutedByStaff: true, camByStaff: true });
  expect(within(box()).getByText(new RegExp(t.mobileRoom.cam.bothByStaff))).toBeTruthy();
  expect(screen.queryByRole('button')).toBeNull();
});
