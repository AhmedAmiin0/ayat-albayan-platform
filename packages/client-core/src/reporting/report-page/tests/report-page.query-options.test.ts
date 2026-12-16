import { REPORT_RUBRICS } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../core/http';
import { answeringCall, parsedCall } from '../../../core/http/testing/answering-call';
import { reportPageKeys } from '../report-page.keys';
import { reportLinkPageQuery } from '../report-page.query-options';

const PUBLIC_ID = 'a'.repeat(32);
const view = {
  public_id: PUBLIC_ID,
  student: { name: 'سارة' },
  teacher: { name: 'أحمد' },
  lesson: { starts_at: '2026-12-16T10:00:00Z', ends_at: '2026-12-16T10:30:00Z' },
  tz: 'Asia/Riyadh',
  report: {
    form_version: 2,
    attendance: null,
    program: null,
    recited: null,
    new_memorization: null,
    revision: null,
    theory: null,
    grades: Object.fromEntries(REPORT_RUBRICS.map((rubric) => [rubric, null])),
    grade_overall: null,
    notes: null,
    homework: null,
    next_plan: null,
    content: null,
    version: 1,
    submitted_at: null,
    edited_at: null,
  },
  attachments: [],
  pdf: null,
};

describe('reportLinkPageQuery', () => {
  it('reads a link page by its public id under the route key', async () => {
    const api = answeringCall(view);
    const query = reportLinkPageQuery(api.call, PUBLIC_ID);
    expect(query.queryKey).toEqual(reportPageKeys.byPublicId.of({ publicId: PUBLIC_ID }));
    await expect(query.queryFn()).resolves.toMatchObject({ public_id: PUBLIC_ID });
    expect(api.requests()).toEqual([{ method: 'GET', path: `/report-pages/${PUBLIC_ID}` }]);
  });

  it('never retries: an unknown or foreign link answers 404 at once', async () => {
    const api = parsedCall();
    api.onRead(() => {
      throw new ApiError(404, { code: 'not_found' });
    });
    const query = reportLinkPageQuery(api.call, PUBLIC_ID);
    expect(query.retry).toBe(false);
    await expect(query.queryFn()).rejects.toMatchObject({ status: 404 });
  });

  it('stays off the disk cache: the view carries short-lived signed links (meta.noPersist)', () => {
    const query = reportLinkPageQuery(answeringCall(view).call, PUBLIC_ID);
    expect(query.meta).toEqual({ noPersist: true });
  });

  it('keys two links apart', () => {
    const api = answeringCall(view);
    const other = reportLinkPageQuery(api.call, 'b'.repeat(32)).queryKey;
    expect(reportLinkPageQuery(api.call, PUBLIC_ID).queryKey).not.toEqual(other);
  });
});
