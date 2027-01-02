import { emptyContent } from '@ab/shared';
import { withSibling } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen } from 'expo-router/testing-library';
import { t } from '@ab/mobile-kit';
import { formResponse } from '@/teacher/report/testing/fixtures';
import { openForm, serveForm, shown } from './group-app.testing';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

test('the new form leads through the students too: an absence sent, the next opens', async () => {
  serveForm(mockApi, withSibling(formResponse({ form_version: 2, content: emptyContent() })));
  await openForm();
  await fireEvent.press(screen.getByRole('radio', { name: t.reports.v2.attendance.absent }));
  await fireEvent.press(screen.getByText(t.reports.group.send.replace('{name}', 'يوسف أحمد')));
  expect(await screen.findByText(/^تم استلام تقرير يوسف أحمد.* بقي تقرير آية\.$/)).toBeTruthy();
  expect(shown('آية')).toBeTruthy();
  const posts = mockApi.writes().filter((r) => r.method === 'POST');
  expect(posts.map((r) => r.path)).toEqual(['/reports/r-1/v2/submit']);
});
