import { screen } from '@testing-library/react-native';
import { renderWithQuery } from '@/test/query';
import { whenIn } from '@/core/lib/clock';
import { formResponseV2 } from '@/teacher/report/testing/fixtures';
import { ReportEntryCardV2 } from '@/teacher/report/v2/ReportEntryCardV2/ReportEntryCardV2';

const shown = (date: Date, tz: string) =>
  [whenIn(date, tz, '12'), whenIn(date, tz, '24')].some((s) => screen.queryByText(s) !== null);

test('the head shows the lesson time in the zone the screen passes, not the student zone', async () => {
  const form = formResponseV2();
  const [entry] = form.entries;
  if (!entry) throw new Error('no entry');
  const start = new Date(form.lesson.starts_at);
  await renderWithQuery(<ReportEntryCardV2 form={form} entry={entry} tz="Europe/London" />);
  expect(shown(start, 'Europe/London')).toBe(true);
  expect(shown(start, 'Asia/Riyadh')).toBe(false);
});
