import { fillSlots } from '@ab/client-core';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { JuzPickerSheet } from '@/teacher/report/v2/picker/JuzPickerSheet';

const p = t.reports.v2.picker;
const onDone = jest.fn();
const onCancel = jest.fn();

async function open(taken: number[] = []) {
  await render(
    <JuzPickerSheet title="المراجعة" taken={taken} room={30} onCancel={onCancel} onDone={onDone} />,
  );
}

const row = (juz: number) =>
  screen.getByRole('checkbox', { name: new RegExp(`^${fillSlots(p.juzItem, { juz })} · `) });
const done = () => screen.getByRole('button', { name: p.done });

beforeEach(() => jest.clearAllMocks());

test('the 30 juz as checkbox rows by number and name, under the title and hint', async () => {
  await open();
  expect(screen.getByText('المراجعة')).toBeTruthy();
  expect(screen.getByText(p.juzHint)).toBeTruthy();
  expect(screen.getAllByRole('checkbox')).toHaveLength(30);
  expect(row(1).props.accessibilityLabel).toBe(`${fillSlots(p.juzItem, { juz: 1 })} · الم`);
  expect(row(30).props.accessibilityLabel).toBe(`${fillSlots(p.juzItem, { juz: 30 })} · عم`);
});

test('«تمّ» writes the ticked juz in pick order; a second tap unticks', async () => {
  await open();
  await fireEvent.press(row(30));
  await fireEvent.press(row(1));
  await fireEvent.press(row(15));
  await fireEvent.press(row(1));
  expect(row(30).props.accessibilityState).toMatchObject({ checked: true });
  expect(row(1).props.accessibilityState).toMatchObject({ checked: false });
  expect(screen.getByText(fillSlots(p.juzSelectedCount, { n: 2 }))).toBeTruthy();
  await fireEvent.press(done());
  expect(onDone).toHaveBeenCalledWith([30, 15]);
});

test('nothing ticked: «تمّ» waits and no count shows; «إلغاء» cancels', async () => {
  await open();
  expect(done().props.accessibilityState).toMatchObject({ disabled: true });
  expect(screen.queryByText(fillSlots(p.juzSelectedCount, { n: 0 }))).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: p.cancel }));
  expect(onCancel).toHaveBeenCalled();
  expect(onDone).not.toHaveBeenCalled();
});

test('a juz already on the track reads «مضاف», is disabled and cannot be ticked', async () => {
  await open([30]);
  expect(row(30).props.accessibilityLabel).toBe(
    `${fillSlots(p.juzItem, { juz: 30 })} · عم · ${p.onTrack}`,
  );
  expect(row(30).props.accessibilityState).toMatchObject({ disabled: true, checked: true });
  await fireEvent.press(row(30));
  expect(done().props.accessibilityState).toMatchObject({ disabled: true });
  expect(row(29).props.accessibilityState).toMatchObject({ disabled: false, checked: false });
});
