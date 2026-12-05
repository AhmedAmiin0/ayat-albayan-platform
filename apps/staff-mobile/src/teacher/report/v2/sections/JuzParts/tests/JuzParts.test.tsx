import { emptyContent, type ReportJuzPart } from '@ab/shared';
import { fireEvent, screen, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { formResponseV2 } from '@/teacher/report/testing/fixtures';
import { ReportEntryCardV2 } from '@/teacher/report/v2/ReportEntryCardV2';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const v2 = t.reports.v2;

async function open(juzParts: ReportJuzPart[]) {
  const form = formResponseV2({ report: { content: { ...emptyContent(), juzParts } } });
  const [entry] = form.entries;
  if (!entry) throw new Error('no entry');
  await renderWithQuery(<ReportEntryCardV2 form={form} entry={entry} tz="Africa/Cairo" />);
}

const grades = (label: string) =>
  within(screen.getByLabelText(v2.rateOf.replace('{title}', label)));
const remove = (label: string) =>
  screen.getByRole('button', { name: `${v2.removeJuz} — ${label}` });

test('a track lists its juz parts by number and name, each with its own grade', async () => {
  await open([
    { kind: 'revision', juz: 30, grade: null },
    { kind: 'revision', juz: 29, grade: 'good' },
  ]);
  expect(screen.getByText('الجزء 30 (عم)')).toBeTruthy();
  expect(screen.getByText('الجزء 29 (تبارك)')).toBeTruthy();
  const good = t.enums.grade.good;
  expect(
    grades('الجزء 29 (تبارك)').getByRole('radio', { name: good }).props.accessibilityState,
  ).toMatchObject({ checked: true });
  const thirty = () => grades('الجزء 30 (عم)').getByRole('radio', { name: good });
  expect(thirty().props.accessibilityState).toMatchObject({ checked: false });
  await fireEvent.press(thirty());
  expect(thirty().props.accessibilityState).toMatchObject({ checked: true });
});

test('«احذف هذا الجزء» removes only that juz part', async () => {
  await open([
    { kind: 'new', juz: 30, grade: null },
    { kind: 'new', juz: 29, grade: null },
  ]);
  await fireEvent.press(remove('الجزء 30 (عم)'));
  expect(screen.queryByText('الجزء 30 (عم)')).toBeNull();
  expect(screen.getByText('الجزء 29 (تبارك)')).toBeTruthy();
});

test('a juz part sits on its own track only', async () => {
  await open([{ kind: 'recited', juz: 1, grade: null }]);
  expect(screen.getAllByText('الجزء 1 (الم)')).toHaveLength(1);
  expect(screen.getAllByRole('button', { name: v2.addJuz })).toHaveLength(3);
});
