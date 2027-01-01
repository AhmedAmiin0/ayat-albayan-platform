import { counted } from '@ab/core';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { DayToggles } from './DayToggles';
import type { DayTogglesProps } from './DayToggles.types';

const day = (weekday: '0' | '1' | '3' | '4' | '6') =>
  screen.getByRole('checkbox', { name: t.enums.weekday[weekday] });

async function show(props: Partial<DayTogglesProps> = {}) {
  const onChange = jest.fn();
  await render(
    <DayToggles value={[0]} onChange={onChange} label={t.booking.courseDays} {...props} />,
  );
  return onChange;
}

test('seven checkboxes from Saturday in the named group, the picked ones checked', async () => {
  await show();
  const boxes = within(screen.getByLabelText(t.booking.courseDays)).getAllByRole('checkbox');
  expect(boxes).toHaveLength(7);
  const saturday = boxes.map((box) => within(box).queryByText(t.enums.weekdayShort['6']));
  expect(saturday.findIndex((text) => text !== null)).toBe(0);
  expect(day('0')).toBeChecked();
  expect(day('1')).not.toBeChecked();
});

test('a tap adds the day and the days go out ascending; a picked one is dropped', async () => {
  const onChange = await show({ value: [4] });
  await fireEvent.press(day('0'));
  expect(onChange).toHaveBeenLastCalledWith([0, 4]);
  await fireEvent.press(day('4'));
  expect(onChange).toHaveBeenLastCalledWith([]);
});

test('a tap past the plan is refused, shown and announced; a good tap clears it', async () => {
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  const onChange = await show({ value: [0, 4], most: 2 });
  await fireEvent.press(day('1'));
  const line = counted(t.courseDays.mostReached, 2);
  expect(onChange).not.toHaveBeenCalled();
  expect(screen.getByText(line)).toBeTruthy();
  expect(announce).toHaveBeenCalledWith(line);
  await fireEvent.press(day('4'));
  expect(onChange).toHaveBeenLastCalledWith([0]);
  expect(screen.queryByText(line)).toBeNull();
});

test('without a plan any number of days is taken', async () => {
  const onChange = await show({ value: [0, 1, 3, 4] });
  await fireEvent.press(day('6'));
  expect(onChange).toHaveBeenLastCalledWith([0, 1, 3, 4, 6]);
});

test('the locked day stays picked and cannot be tapped, with its line', async () => {
  const onChange = await show({ value: [], locked: 3 });
  expect(day('3')).toBeChecked();
  expect(day('3')).toBeDisabled();
  await fireEvent.press(day('3'));
  expect(onChange).not.toHaveBeenCalled();
  expect(screen.getByText(t.booking.dayLocked)).toBeTruthy();
});

test('the pills show short names, said in full, and count the picks against the plan', async () => {
  await show({ value: [0, 4], most: 3 });
  expect(within(day('0')).getByText(t.enums.weekdayShort['0'])).toBeTruthy();
  const count = t.courseDays.dayCount.replace('{n}', '2').replace('{m}', '3');
  expect(screen.getByText(count)).toBeTruthy();
});

test('no plan, no count', async () => {
  await show({ value: [0] });
  expect(screen.queryByText(t.courseDays.dayCount.replace('{n}', '1').replace('{m}', '7'))).toBeNull();
});
