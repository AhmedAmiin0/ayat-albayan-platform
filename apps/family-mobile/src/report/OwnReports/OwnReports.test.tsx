import { currentServerNow } from '@ab/client-core';
import { screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { localDateIn } from '@ab/time';
import { freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { report, student } from '@/portal/portal.fixtures';
import { OwnReports } from './OwnReports';
import { mockCall } from '@ab/testing/mock-call';

const mockReports: { reports: unknown[] } = { reports: [] };
jest.mock('expo-router', () => ({ router: { back: jest.fn(), push: jest.fn() } }));
const mockApi = mockCall();
mockApi.onRead(async () => mockReports);
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const R = t.portal.app.reports;
const show = () => renderWithQuery(<OwnReports student={student()} />, freshQueryClient());

test('no sent report: the empty note', async () => {
  mockReports.reports = [];
  await show();
  expect(await screen.findByText(R.empty)).toBeTruthy();
});

test("this month's count on top, then a row per report", async () => {
  // The 15th, so a row's day tile never reads like the count of 2.
  const mid = new Date(`${localDateIn(currentServerNow(), student().tz).slice(0, 7)}-15T12:00:00Z`);
  mockReports.reports = [report(mid, { id: 'a' }), report(mid, { id: 'b' })];
  await show();
  expect(await screen.findByText(R.thisMonth)).toBeTruthy();
  expect(screen.getAllByText('2').length).toBeGreaterThan(0);
  expect(screen.getAllByRole('button', { name: t.portal.openReport })).toHaveLength(2);
});

test('reports from an older month only: this month counts zero', async () => {
  mockReports.reports = [report(new Date('2025-01-10T10:00:00Z'))];
  await show();
  expect(await screen.findByText('0')).toBeTruthy();
  expect(screen.getAllByRole('button', { name: t.portal.openReport })).toHaveLength(1);
});
