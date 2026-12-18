import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { kid } from '@ab/web-kit/portal/portal.fixtures';
import { renderPortal } from '@ab/web-kit/portal/portal.render';
import { LessonPage } from './LessonPage';
import { lessonPage, recording, signed } from '@ab/web-kit/portal/recordings/recordings.fixtures';
import { mockCall } from '@ab/testing/mock-call';
import { MARKED_LINE, lessonBookPages } from '@ab/web-kit/portal/book-pages/book-pages.fixtures';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const F = t.lessonFiles;
const onBack = vi.fn();
const onOpenReport = vi.fn();
const BOOK_PAGES = '/lessons/L1/book-pages';
const show = (pages = lessonBookPages([])) => {
  mockApi.answer('GET', BOOK_PAGES, pages);
  return renderPortal(
    <LessonPage student={kid()} lessonId="L1" onOpenReport={onOpenReport} onBack={onBack} />,
  );
};

afterEach(() => {
  mockApi.reset('read');
  mockApi.reset('write');
  vi.clearAllMocks();
});

describe('LessonPage (`/lesson/<id>`, board FamFilesWebNoRec)', () => {
  it('a lesson with no recording: its title, the files with the report PDF first, the report', async () => {
    mockApi.onRead(() => lessonPage({ recordings: [] }));
    show();
    expect(screen.getByRole('heading', { name: F.lessonPage })).toBeTruthy();
    expect(await screen.findByText('ورقة الواجب')).toBeTruthy();
    expect(mockApi.reads()).toContainEqual({
      method: 'GET',
      path: '/portal/students/s1/lessons/L1/files',
    });
    expect(screen.getByRole('heading', { level: 1, name: /^حلقة / })).toBeTruthy();
    expect(screen.getByText(F.header.replace('{n}', '2'))).toBeTruthy();
    expect(screen.queryByLabelText(F.recording, { selector: 'audio' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: F.openReport }));
    expect(onOpenReport).toHaveBeenCalledWith({ reportId: 'r-L1', recordingId: null });
    fireEvent.click(screen.getByRole('button', { name: t.common.back }));
    expect(onBack).toHaveBeenCalled();
    await vi.waitFor(() => expect(mockApi.reads().map((r) => r.path)).toContain(BOOK_PAGES));
    const pagesHeading = () => screen.queryByRole('heading', { name: t.bookPages.tab });
    await vi.waitFor(() => expect(pagesHeading()).toBeNull());
  });

  it('a lesson with marked book pages: «الصفحات» with each page and what was marked', async () => {
    mockApi.onRead(() => lessonPage({ recordings: [] }));
    show(lessonBookPages());
    expect(await screen.findByRole('heading', { level: 2, name: t.bookPages.tab })).toBeTruthy();
    expect(await screen.findByText(MARKED_LINE)).toBeTruthy();
    expect(screen.getByRole('img', { name: MARKED_LINE })).toBeTruthy();
  });

  it('a video recording plays with its picture, the student’s code over it', async () => {
    mockApi.onRead(() => lessonPage({ recordings: [recording({ media: 'video' })] }));
    mockApi.onWrite(() => signed('https://files.example/v.mp4'));
    show();
    const video = await screen.findByLabelText(F.recording, { selector: 'video' });
    expect(video.getAttribute('src')).toBe('https://files.example/v.mp4');
    expect(screen.getAllByText('AB-0201')).toHaveLength(2);
    expect(screen.getByText(t.familyFiles.videoChip.replace('{minutes}', '44'))).toBeTruthy();
    expect(screen.getByRole('button', { name: t.familyFiles.fullscreen })).toBeTruthy();
  });

  it('a lesson the family cannot open (404): «صفحة الحلقة» with a retry', async () => {
    mockApi.onRead(() => Promise.reject(new Error('lesson_not_found')));
    show();
    expect(await screen.findByText(t.common.loadFailed)).toBeTruthy();
    expect(screen.getByRole('heading', { name: F.lessonPage })).toBeTruthy();
  });
});
