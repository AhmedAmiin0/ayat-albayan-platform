import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { kid } from '@ab/web-kit/portal/portal.fixtures';
import { renderPortal } from '@ab/web-kit/portal/portal.render';
import { lessonPage, recording } from '@ab/web-kit/portal/recordings/recordings.fixtures';
import { pageView } from '@ab/web-kit/report/page.fixture';
import { mockCall } from '@ab/testing/mock-call';
import { LessonHead } from './LessonHead';
import { ReportBlock } from './ReportBlock';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const chip = (minutes: string) => t.familyFiles.videoChip.replace('{minutes}', minutes);

afterEach(() => mockApi.reset('read'));

describe('LessonHead', () => {
  it('titles the lesson at the given heading level', () => {
    renderPortal(<LessonHead view={lessonPage()} student={kid()} level={1} />);
    expect(screen.getByRole('heading', { level: 1, name: /^حلقة / })).toBeTruthy();
  });

  it('uses an h2 in the recordings tab', () => {
    renderPortal(<LessonHead view={lessonPage()} student={kid()} level={2} />);
    expect(screen.getByRole('heading', { level: 2, name: /^حلقة / })).toBeTruthy();
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
  });

  it('shows the video chip with its minutes only for a video recording', () => {
    const video = lessonPage({ recordings: [recording({ media: 'video' })] });
    const { unmount } = renderPortal(<LessonHead view={video} student={kid()} level={2} />);
    expect(screen.getByText(chip('44'))).toBeTruthy();
    unmount();
    renderPortal(<LessonHead view={lessonPage()} student={kid()} level={2} />);
    expect(screen.queryByText(chip('44'))).toBeNull();
  });
});

describe('ReportBlock', () => {
  it('shows the summary and opens the report without a recording', async () => {
    mockApi.onRead(() => pageView());
    const onOpenReport = vi.fn();
    renderPortal(<ReportBlock reportId="r-L1" onOpenReport={onOpenReport} />);
    expect(await screen.findByText('أداء ممتاز')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.lessonFiles.openReport }));
    expect(onOpenReport).toHaveBeenCalledWith({ reportId: 'r-L1', recordingId: null });
  });
});
