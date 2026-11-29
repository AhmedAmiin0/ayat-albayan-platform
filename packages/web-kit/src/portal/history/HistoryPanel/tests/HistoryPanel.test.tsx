import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { HistoryPanel } from '@ab/web-kit/portal/history/HistoryPanel/HistoryPanel';
import { historyRow, kid } from '@ab/web-kit/portal/portal.fixtures';
import { portalApi } from '@ab/web-kit/portal/portal.api-fixture';
import { renderPortal } from '@ab/web-kit/portal/portal.render';
import { reloadSeenReports } from '@ab/web-kit/portal/use-seen-reports';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const onOpenReport = vi.fn();

describe('HistoryPanel «حضرها» / «غاب عنها»', () => {
  afterEach(() => {
    mockApi.reset('read');
    onOpenReport.mockReset();
    localStorage.clear();
    reloadSeenReports();
  });

  it('attended: a report marked «جديد» opens and loses the mark; pages load on «عرض المزيد»', async () => {
    const older = historyRow({
      lesson_id: 'h2',
      report_id: null,
      starts_at: '2026-09-02T16:00:00.000Z',
    });
    mockApi.onRead(
      byPath(
        portalApi({
          attended: (path: string) =>
            path.includes('cursor=')
              ? { rows: [older], next_cursor: null }
              : {
                  rows: [historyRow({ recording_id: 'rec1' })],
                  next_cursor: '2026-10-20T16:00:00.000Z',
                },
        }),
      ),
    );
    renderPortal(<HistoryPanel student={kid()} status="attended" onOpenReport={onOpenReport} />);
    expect(await screen.findByText(t.portal.newReport)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: t.portal.openReport }));
    expect(onOpenReport).toHaveBeenCalledWith({ reportId: 'r1', recordingId: 'rec1' });
    expect(screen.queryByText(t.portal.newReport)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: t.portal.more }));
    await vi.waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(2));
    expect(screen.getAllByRole('region')).toHaveLength(2);
    expect(screen.queryByRole('button', { name: t.portal.more })).toBeNull();
    expect(mockApi.reads()).toContainEqual({
      method: 'GET',
      path: '/portal/students/s1/history?status=attended',
    });
  });

  it('absent: the date, the teacher, «غياب بعذر» and the family’s reason', async () => {
    const rows = [
      historyRow({ lesson_id: 'a1', outcome: 'absent', report_id: null }),
      historyRow({ lesson_id: 'a2', outcome: 'excused', report_id: null, absence_reason: 'سفر' }),
    ];
    mockApi.onRead(byPath(portalApi({ absent: { rows, next_cursor: null } })));
    renderPortal(<HistoryPanel student={kid()} status="absent" onOpenReport={onOpenReport} />);
    expect(await screen.findByText(t.portal.absenceReason.replace('{reason}', 'سفر'))).toBeTruthy();
    expect(screen.getAllByText(t.portal.excused)).toHaveLength(1);
    expect(screen.getAllByText(t.portal.withTeacher.replace('{teacher}', 'أبرار'))).toHaveLength(2);
    expect(screen.queryByRole('button', { name: t.portal.openReport })).toBeNull();
  });

  it('nothing yet: the list’s own empty state', async () => {
    mockApi.onRead(byPath(portalApi()));
    renderPortal(<HistoryPanel student={kid()} status="absent" onOpenReport={onOpenReport} />);
    expect(await screen.findByText(t.portal.absentEmpty)).toBeTruthy();
  });
});
