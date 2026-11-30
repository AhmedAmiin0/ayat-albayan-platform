import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../core/http';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { teacherCalls } from '../teachers-api';

const emptyPage = { items: [], total: 0, page: 2, pageSize: 25 };

describe('teacher list read (R-TCH-01, R-NFR-08)', () => {
  it('reads GET /teachers with the page, sort and column filters', async () => {
    const api = answeringCall(emptyPage);
    const read = teacherCalls(api.call).list({
      page: 2,
      pageSize: 25,
      sort: 'name',
      name: 'سارة',
    });
    await expect(read).resolves.toEqual(emptyPage);
    const path = `/teachers?page=2&pageSize=25&sort=name&name=${encodeURIComponent('سارة')}`;
    expect(api.reads()).toEqual([{ method: 'GET', path }]);
  });

  it('hands the read signal on, so a closed list frees its read', async () => {
    const api = answeringCall(emptyPage);
    const abort = new AbortController();
    await teacherCalls(api.call).list({ page: 2, pageSize: 25 }, abort.signal);
    const path = '/teachers?page=2&pageSize=25';
    expect(api.reads()).toEqual([{ method: 'GET', path, signal: abort.signal }]);
  });

  it('leaves blank filters out of the query', async () => {
    const api = answeringCall(emptyPage);
    await teacherCalls(api.call).list({ page: 1, phone: '' });
    expect(api.reads()).toEqual([{ method: 'GET', path: '/teachers?page=1' }]);
  });

  it('rejects an answer that is not a page of teacher rows', async () => {
    const api = answeringCall({ items: [] });
    const read = teacherCalls(api.call).list({ page: 1 });
    await expect(read).rejects.toBeInstanceOf(ApiError);
    await expect(read).rejects.toMatchObject({ body: { code: 'bad_response' } });
  });
});
