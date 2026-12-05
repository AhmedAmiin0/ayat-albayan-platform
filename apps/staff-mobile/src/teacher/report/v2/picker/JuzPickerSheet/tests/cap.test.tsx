import { fillSlots } from '@ab/client-core';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { JuzPickerSheet } from '@/teacher/report/v2/picker/JuzPickerSheet';

const p = t.reports.v2.picker;
const onDone = jest.fn();

const row = (juz: number) =>
  screen.getByRole('checkbox', { name: new RegExp(`^${fillSlots(p.juzItem, { juz })} · `) });

test('more ticked than the form has room for: says how many fit before «تمّ»', async () => {
  await render(
    <JuzPickerSheet
      title="الحفظ الجديد"
      taken={[]}
      room={2}
      onCancel={jest.fn()}
      onDone={onDone}
    />,
  );
  const over = fillSlots(p.overCap, { left: 2 });
  await fireEvent.press(row(1));
  await fireEvent.press(row(2));
  expect(screen.queryByText(over)).toBeNull();
  await fireEvent.press(row(3));
  expect(screen.getByText(over)).toBeTruthy();
  await fireEvent.press(row(3));
  expect(screen.queryByText(over)).toBeNull();
});

test('a full form (no room) says none fit as soon as one is ticked', async () => {
  await render(
    <JuzPickerSheet
      title="الحفظ الجديد"
      taken={[]}
      room={0}
      onCancel={jest.fn()}
      onDone={onDone}
    />,
  );
  await fireEvent.press(row(5));
  expect(screen.getByText(fillSlots(p.overCap, { left: 0 }))).toBeTruthy();
});
