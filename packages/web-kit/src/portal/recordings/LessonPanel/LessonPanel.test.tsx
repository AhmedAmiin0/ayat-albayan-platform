import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { kid } from '@ab/web-kit/portal/portal.fixtures';
import { renderPortal } from '@ab/web-kit/portal/portal.render';
import { lessonPage, signed } from '@ab/web-kit/portal/recordings/recordings.fixtures';
import { pageView } from '@ab/web-kit/report/page.fixture';
import { mockCall } from '@ab/testing/mock-call';
import { LessonPanel } from './LessonPanel';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const F = t.lessonFiles;
const reads = (view = lessonPage()) =>
  mockApi.onRead(async ({ path }) => (path.startsWith('/report-pages') ? pageView() : view));

afterEach(() => {
  mockApi.reset('read');
  mockApi.reset('write');
});

describe('LessonPanel', () => {
  it('shows the lesson head, its recording, the report and the files', async () => {
    reads();
    mockApi.onWrite(() => signed('https://files.example/a.mp3'));
    const onOpenReport = vi.fn();
    renderPortal(<LessonPanel student={kid()} lessonId="L1" onOpenReport={onOpenReport} />);
    expect(screen.getByRole('region', { name: F.lessonPage })).toBeTruthy();
    expect(await screen.findByRole('heading', { level: 2, name: /^حلقة / })).toBeTruthy();
    expect(await screen.findByLabelText(F.recording, { selector: 'audio' })).toBeTruthy();
    expect(await screen.findByText('أداء ممتاز')).toBeTruthy();
    expect(screen.getByText('ورقة الواجب')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: F.openReport }));
    expect(onOpenReport).toHaveBeenCalledWith({ reportId: 'r-L1', recordingId: null });
  });

  it('leaves out the report block when the lesson has no sent report', async () => {
    reads(lessonPage({ report_id: null, recordings: [] }));
    renderPortal(<LessonPanel student={kid()} lessonId="L1" onOpenReport={vi.fn()} />);
    expect(await screen.findByText('ورقة الواجب')).toBeTruthy();
    expect(screen.queryByRole('button', { name: F.openReport })).toBeNull();
    expect(screen.queryByText(F.reportPdf)).toBeNull();
  });

  it('keeps its region and shows the load error when the lesson cannot be read', async () => {
    mockApi.onRead(() => Promise.reject(new Error('lesson_not_found')));
    renderPortal(<LessonPanel student={kid()} lessonId="L1" onOpenReport={vi.fn()} />);
    expect(await screen.findByText(t.common.loadFailed)).toBeTruthy();
    expect(screen.getByRole('region', { name: F.lessonPage })).toBeTruthy();
  });
});
