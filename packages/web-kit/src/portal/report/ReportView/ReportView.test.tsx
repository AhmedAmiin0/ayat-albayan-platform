import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ReportView } from './ReportView';
import { pageView } from '@ab/web-kit/report/page.fixture';
import { portalApi } from '@ab/web-kit/portal/portal.api-fixture';
import { renderPortal } from '@ab/web-kit/portal/portal.render';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const onBack = vi.fn();
const show = (recordingId: string | null = null) =>
  renderPortal(
    <ReportView studentId="s1" report={{ reportId: 'r1', recordingId }} onBack={onBack} />,
  );
const stubTab = () => {
  const tab = { location: { href: '' }, close: vi.fn(), opener: null };
  vi.stubGlobal(
    'open',
    vi.fn(() => tab),
  );
  return tab;
};

describe('ReportView «تقرير الحلقة»', () => {
  afterEach(() => {
    mockApi.reset('read');
    mockApi.reset('write');
    onBack.mockReset();
    vi.unstubAllGlobals();
  });

  it('the report page’s content with its header and PDF; the recording by a fresh signed link', async () => {
    const tab = stubTab();
    mockApi.onRead(byPath(portalApi({ reportPage: pageView() })));
    mockApi.onWrite(() => ({ url: 'https://files.example.org/rec', expires_at: 'x' }));
    show('rec1');
    expect(await screen.findByText('أداء ممتاز')).toBeTruthy();
    expect(screen.getByText(t.reportPage.teacher.replace('{name}', 'أبرار'))).toBeTruthy();
    expect(screen.getByRole('link', { name: t.reportPage.downloadPdf })).toBeTruthy();
    expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/report-pages/by-report/r1' });
    fireEvent.click(screen.getByRole('button', { name: t.portal.openRecording }));
    await vi.waitFor(() => expect(tab.location.href).toBe('https://files.example.org/rec'));
    const recording = '/portal/students/s1/recordings/rec1/url';
    expect(mockApi.writes()).toContainEqual({ method: 'POST', path: recording, body: undefined });
    fireEvent.click(screen.getByRole('button', { name: t.portal.backToLessons }));
    expect(onBack).toHaveBeenCalled();
  });

  it('no recording: no recording button', async () => {
    mockApi.onRead(byPath(portalApi({ reportPage: pageView() })));
    show();
    expect(await screen.findByText('أداء ممتاز')).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.portal.openRecording })).toBeNull();
  });

  it('the page cannot be read: the PDF still opens by the portal link; a failure says so', async () => {
    const tab = stubTab();
    mockApi.onRead(byPath(portalApi()));
    mockApi.onWrite(() => Promise.reject(new Error('gone')));
    show();
    fireEvent.click(await screen.findByRole('button', { name: t.portal.openPdf }));
    expect(await screen.findByText(t.portal.fileFailed)).toBeTruthy();
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/portal/students/s1/reports/r1/url',
      body: undefined,
    });
    expect(tab.close).toHaveBeenCalled();
  });

  it('a page that goes back in history names the button «رجوع»', async () => {
    mockApi.onRead(byPath(portalApi({ reportPage: pageView() })));
    renderPortal(
      <ReportView
        studentId="s1"
        report={{ reportId: 'r1', recordingId: null }}
        onBack={onBack}
        backLabel={t.common.back}
      />,
    );
    fireEvent.click(await screen.findByRole('button', { name: t.common.back }));
    expect(onBack).toHaveBeenCalled();
  });
});
