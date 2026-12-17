import { screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { renderPortal } from '@ab/web-kit/portal/portal.render';
import { pageView } from '@ab/web-kit/report/page.fixture';
import { mockCall } from '@ab/testing/mock-call';
import { ReportSummary } from './ReportSummary';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const F = t.lessonFiles;

afterEach(() => mockApi.reset('read'));

describe('ReportSummary', () => {
  it('shows the filled lines of the report under its heading', async () => {
    mockApi.onRead(() => pageView());
    renderPortal(<ReportSummary reportId="r-L1" />);
    expect(await screen.findByText('أداء ممتاز')).toBeTruthy();
    expect(screen.getByRole('region', { name: F.reportSummary })).toBeTruthy();
    expect(screen.getByText('مراجعة الملك')).toBeTruthy();
    expect(mockApi.reads()).toContainEqual({
      method: 'GET',
      path: '/report-pages/by-report/r-L1',
    });
  });

  it('shows at most five lines and skips the empty ones', async () => {
    mockApi.onRead(() => pageView());
    const { container } = renderPortal(<ReportSummary reportId="r-L1" />);
    await screen.findByText('أداء ممتاز');
    const values = [...container.querySelectorAll('dd')].map((d) => d.textContent);
    expect(values.length).toBeLessThanOrEqual(5);
    expect(values.every((v) => v !== '')).toBe(true);
  });

  it('renders nothing when the report cannot be read', async () => {
    mockApi.onRead(() => Promise.reject(new Error('report_not_found')));
    const { container } = renderPortal(<ReportSummary reportId="r-L1" />);
    await waitFor(() => expect(mockApi.reads()).toHaveLength(1));
    expect(container.innerHTML).toBe('');
  });
});
