import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { startDraft } from '@/teacher/report/v2/picker/picker-state';
import { SurahPickerSheet } from '@/teacher/report/v2/picker/SurahPickerSheet/SurahPickerSheet';

const p = t.reports.v2.picker;
const onDone = jest.fn();

async function open(start = startDraft({ current: null, last: null }), room = 9) {
  await render(
    <SurahPickerSheet
      title="الحفظ الجديد"
      start={start}
      recent={[]}
      room={room}
      onCancel={jest.fn()}
      onDone={onDone}
    />,
  );
}

beforeEach(() => jest.clearAllMocks());

const row = (n: number) => screen.getByLabelText(new RegExp(`^${n} · `));
/** The list is windowed: find a surah by its number first, then tap its row. */
const tick = async (n: number) => {
  await fireEvent.changeText(screen.getByLabelText(p.search), String(n));
  await fireEvent.press(row(n));
};

test('several surahs at once: checkbox rows, «تمّ» writes a part per surah', async () => {
  await open();
  expect(screen.getByText(p.multiHint)).toBeTruthy();
  await tick(112);
  await tick(113);
  await tick(114);
  await fireEvent.changeText(screen.getByLabelText(p.search), '113');
  expect(row(113).props.accessibilityRole).toBe('checkbox');
  expect(row(113).props.accessibilityState).toMatchObject({ checked: true });
  expect(screen.getByText(p.selectedCount.replace('{n}', '3'))).toBeTruthy();
  expect(screen.queryByLabelText(p.from)).toBeNull();
  await fireEvent.press(row(113));
  expect(row(113).props.accessibilityState).toMatchObject({ checked: false });
  await fireEvent.press(screen.getByRole('button', { name: p.done }));
  expect(onDone).toHaveBeenCalledWith([
    { surah: 112, from: 1, to: 4 },
    { surah: 114, from: 1, to: 6 },
  ]);
});

test('one surah in multi mode still narrows its range with the steppers', async () => {
  await open();
  await tick(67);
  await fireEvent.changeText(screen.getByLabelText(p.to), '20');
  await fireEvent.press(screen.getByRole('button', { name: p.done }));
  expect(onDone).toHaveBeenCalledWith([{ surah: 67, from: 1, to: 20 }]);
});

test('opens with the suggested surah ticked; unticking all disables «تمّ»', async () => {
  await open(startDraft({ current: null, last: { surah: 67, from: 1, to: 15 } }));
  expect(row(67).props.accessibilityState).toMatchObject({ checked: true });
  await tick(67);
  expect(screen.getByRole('button', { name: p.done }).props.accessibilityState).toMatchObject({
    disabled: true,
  });
});

test('editing a part ticks more surahs too: its range stays until a second is ticked', async () => {
  await open(startDraft({ current: { surah: 67, from: 1, to: 15 }, last: null }));
  expect(screen.getByText(p.multiHint)).toBeTruthy();
  expect(row(67).props.accessibilityRole).toBe('checkbox');
  expect(screen.getByLabelText(p.to).props.value).toBe('15');
  await tick(68);
  expect(screen.queryByLabelText(p.from)).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: p.done }));
  expect(onDone).toHaveBeenCalledWith([
    { surah: 67, from: 1, to: 30 },
    { surah: 68, from: 1, to: 52 },
  ]);
});

test('more surahs ticked than fit: says how many fit before «تمّ»', async () => {
  await open(undefined, 2);
  const over = p.overCap.replace('{left}', '2');
  await tick(112);
  await tick(113);
  expect(screen.queryByText(over)).toBeNull();
  await tick(114);
  expect(screen.getByText(over)).toBeTruthy();
});
