import { StudentFormContext } from '@ab/client-core';
import { fireEvent, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { formResponseV2 } from '@/teacher/report/testing/fixtures';
import { ReportEntryCardV2 } from '@/teacher/report/v2/ReportEntryCardV2';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
// jest-expo's window reports fontScale 2.
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: 360, height: 780, scale: 3, fontScale: 1 }),
}));

/** The row inside a 360 pt phone: 16 pt of page on each side. */
const layout = { nativeEvent: { layout: { width: 328, height: 48, x: 0, y: 0 } } };

async function directionFor(name: string | null) {
  const form = formResponseV2();
  const [entry] = form.entries;
  if (!entry) throw new Error('no entry');
  const port = { name, sent: () => undefined, tell: () => undefined };
  await renderWithQuery(
    <StudentFormContext value={port}>
      <ReportEntryCardV2 form={form} entry={entry} tz="Africa/Cairo" />
    </StudentFormContext>,
  );
  const row = screen.getByTestId('report-footer-actions');
  await fireEvent(row, 'layout', layout);
  return StyleSheet.flatten(screen.getByTestId('report-footer-actions').props.style).flexDirection;
}

test('a name of three words on a small phone: the buttons stand one under the other', async () => {
  expect(await directionFor('عبد الرحمن إبراهيم')).toBe('column');
  const label = t.reports.group.send.replace('{name}', 'عبد الرحمن إبراهيم');
  expect(screen.getByRole('button', { name: label })).toBeTruthy();
});

test('one student: the two short labels share the row, as before', async () => {
  expect(await directionFor(null)).toBe('row');
});
