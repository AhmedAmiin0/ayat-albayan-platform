import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { historyRow, kid } from '@ab/web-kit/portal/portal.fixtures';
import { portalApi } from '@ab/web-kit/portal/portal.api-fixture';
import { renderPortal } from '@ab/web-kit/portal/portal.render';
import { HistoryPanel } from '@ab/web-kit/portal/history/HistoryPanel/HistoryPanel';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const rows = [historyRow(), historyRow({ lesson_id: 'h2', report_id: null })];

afterEach(() => mockApi.reset('read'));

describe('«ملفات الحلقة» on an attended lesson (board FamFilesWebAttended)', () => {
  it('opens the lesson’s own page beside its sent report', async () => {
    mockApi.onRead(byPath(portalApi({ attended: { rows, next_cursor: null } })));
    const onOpenLesson = vi.fn();
    renderPortal(
      <HistoryPanel
        student={kid()}
        status="attended"
        onOpenReport={vi.fn()}
        onOpenLesson={onOpenLesson}
      />,
    );
    const files = await screen.findAllByRole('button', { name: t.lessonFiles.title });
    expect(files).toHaveLength(1);
    fireEvent.click(files[0] as HTMLElement);
    expect(onOpenLesson).toHaveBeenCalledWith('h1');
  });

  it('the staff pages pass no lesson page: no such button', async () => {
    mockApi.onRead(byPath(portalApi({ attended: { rows, next_cursor: null } })));
    renderPortal(<HistoryPanel student={kid()} status="attended" onOpenReport={vi.fn()} />);
    expect(await screen.findAllByRole('button', { name: t.portal.openReport })).toHaveLength(1);
    expect(screen.queryByRole('button', { name: t.lessonFiles.title })).toBeNull();
  });
});
