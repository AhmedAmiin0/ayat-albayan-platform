import { fillSlots } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import { juzRows } from '@/teacher/report/v2/picker/JuzPickerSheet/juz-picker.helpers';

const p = t.reports.v2.picker;

test('the 30 juz in order, each by number and name, none ticked at first', () => {
  const rows = juzRows({ taken: [], picked: [] });
  expect(rows).toHaveLength(30);
  expect(rows[0]).toEqual({
    juz: 1,
    item: fillSlots(p.juzItem, { juz: 1 }),
    name: 'الم',
    taken: false,
    checked: false,
    label: `${fillSlots(p.juzItem, { juz: 1 })} · الم`,
  });
  expect(rows.map((r) => r.juz)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
});

test('a juz on the track reads «مضاف» and shows ticked; a picked one is ticked', () => {
  const rows = juzRows({ taken: [30], picked: [2] });
  expect(rows[29]).toMatchObject({
    taken: true,
    checked: true,
    label: expect.stringMatching(new RegExp(` · ${p.onTrack}$`)),
  });
  expect(rows[1]).toMatchObject({ taken: false, checked: true });
  expect(rows[2]).toMatchObject({ taken: false, checked: false });
});
