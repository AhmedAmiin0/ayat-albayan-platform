import { fillSlots } from '@ab/client-core';
import { emptyContent, MAX_JUZ_PARTS, type ReportJuzPart } from '@ab/shared';
import { fireEvent, screen } from '@testing-library/react-native';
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
const p = v2.picker;

async function open(juzParts: ReportJuzPart[] = []) {
  const form = formResponseV2({ report: { content: { ...emptyContent(), juzParts } } });
  const [entry] = form.entries;
  if (!entry) throw new Error('no entry');
  await renderWithQuery(<ReportEntryCardV2 form={form} entry={entry} tz="Africa/Cairo" />);
}

const row = (juz: number) =>
  screen.getByRole('checkbox', { name: new RegExp(`^${fillSlots(p.juzItem, { juz })} · `) });

async function openSheet(track: number) {
  const add = screen.getAllByRole('button', { name: v2.addJuz })[track];
  if (!add) throw new Error('no add');
  await fireEvent.press(add);
}

test('«+ أضف جزءًا كاملًا» opens the juz sheet for that track; «تمّ» adds the ticked juz', async () => {
  await open();
  await openSheet(2);
  expect(screen.getByText(`${p.juzTitle} · ${v2.segment.revision}`)).toBeTruthy();
  await fireEvent.press(row(2));
  await fireEvent.press(row(1));
  await fireEvent.press(screen.getByRole('button', { name: p.done }));
  expect(screen.queryByText(p.juzHint)).toBeNull();
  const labels = screen.getAllByText(/^الجزء \d+ \(/).map((n) => n.props.children);
  expect(labels).toEqual(['الجزء 2 (سيقول)', 'الجزء 1 (الم)']);
});

test('the sheet shows the track’s juz as already added; «إلغاء» adds nothing', async () => {
  await open([{ kind: 'new', juz: 30, grade: null }]);
  await openSheet(1);
  expect(row(30).props.accessibilityState).toMatchObject({ disabled: true });
  await fireEvent.press(row(29));
  await fireEvent.press(screen.getByRole('button', { name: p.cancel }));
  expect(screen.queryByText('الجزء 29 (تبارك)')).toBeNull();
});

test('a full form offers no juz on any track and says why', async () => {
  const all = Array.from({ length: MAX_JUZ_PARTS }, (_, i) => ({
    kind: 'recited' as const,
    juz: i + 1,
    grade: null,
  }));
  await open(all);
  expect(screen.queryByRole('button', { name: v2.addJuz })).toBeNull();
  expect(screen.getAllByText(fillSlots(v2.juzFull, { max: MAX_JUZ_PARTS }))).toHaveLength(3);
});
