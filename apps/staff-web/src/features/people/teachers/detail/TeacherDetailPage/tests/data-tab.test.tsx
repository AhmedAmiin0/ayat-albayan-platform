import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { FATMA, RESPONSES } from './teacher-detail.fixtures';
import { renderPage as renderWith } from './teacher-detail.testing';

vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
const renderPage = () => renderWith(mockApi);

describe('TeacherDetailPage «البيانات» tab (R-TCH-01, UX-R2-74)', () => {
  it('«البيانات» tab lists the record, LTR values isolated', async () => {
    renderPage();
    fireEvent.click(await screen.findByRole('tab', { name: t.teachers.tabData }));
    const panel = screen.getByRole('tabpanel', { name: t.teachers.tabData });
    expect(within(panel).getByText('Africa/Cairo').getAttribute('dir')).toBe('ltr');
    expect(within(panel).getByText('Fatma')).toBeTruthy();
    expect(screen.queryByRole('table', { name: t.availability.title })).toBeNull();
  });

  it('«البيانات» shows the meeting mode: the academy default with what it resolves to, or the chosen one', async () => {
    RESPONSES['/teachers/t1'] = { ...FATMA, platform_classroom: true };
    renderPage();
    fireEvent.click(await screen.findByRole('tab', { name: t.teachers.tabData }));
    const row = screen.getByText(t.teachers.meetingMode).parentElement;
    expect(row?.textContent).toContain(
      `${t.teachers.meetingModeOption.academy} ${t.teachers.meetingModeResolves.platform}`,
    );
    RESPONSES['/teachers/t1'] = FATMA;
  });

  it('«البيانات»: a teacher set to the fixed link reads that option', async () => {
    RESPONSES['/teachers/t1'] = { ...FATMA, meeting_mode: 'static', platform_classroom: false };
    renderPage();
    fireEvent.click(await screen.findByRole('tab', { name: t.teachers.tabData }));
    expect(screen.getByText(t.teachers.meetingMode).nextElementSibling?.textContent).toBe(
      t.teachers.meetingModeOption.static,
    );
    RESPONSES['/teachers/t1'] = FATMA;
  });

  it('«البيانات» tab: the rates sit with the facts, in Western digits (UX-R2-74)', async () => {
    renderPage();
    fireEvent.click(await screen.findByRole('tab', { name: t.teachers.tabData }));
    const rates = (await screen.findByRole('heading', { name: t.teachers.rates })).parentElement;
    if (!rates) throw new Error('rates missing');
    expect(within(rates).getByRole('rowheader', { name: t.teachers.rate30 })).toBeTruthy();
    expect(within(rates).getByText('85')).toBeTruthy();
    expect(within(rates).queryByText(t.teachers.rate60)).toBeNull();
  });
});
