import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../../core/http';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { studentCalls } from '../students-api';

const TEACHER = '44444444-4444-4444-8444-444444444444';
const emptyPage = { items: [], total: 0, page: 1, pageSize: 20 };

describe('student list read (R-STU-01, R-NFR-08)', () => {
  it('reads GET /students with the search, page, filters and sort', async () => {
    const api = answeringCall(emptyPage);
    const query = { search: 'AB', page: 1, pageSize: 20, status: 'trial,active', teacher: TEACHER };
    const read = studentCalls(api.call).list({ ...query, sort: 'code', dir: 'desc' });
    await expect(read).resolves.toEqual(emptyPage);
    const path =
      `/students?search=AB&page=1&pageSize=20&status=trial%2Cactive&teacher=${TEACHER}` +
      '&sort=code&dir=desc';
    expect(api.reads()).toEqual([{ method: 'GET', path }]);
  });

  it('hands the read signal on, so a superseded search frees its read', async () => {
    const api = answeringCall(emptyPage);
    const abort = new AbortController();
    await studentCalls(api.call).list({ page: 2, pageSize: 50 }, abort.signal);
    const path = '/students?page=2&pageSize=50';
    expect(api.reads()).toEqual([{ method: 'GET', path, signal: abort.signal }]);
  });

  it('sends no empty search', async () => {
    const api = answeringCall(emptyPage);
    await studentCalls(api.call).list({ search: '', page: 1, pageSize: 20 });
    expect(api.reads()).toEqual([{ method: 'GET', path: '/students?page=1&pageSize=20' }]);
  });

  it('rejects an answer that is not a page of student rows', async () => {
    const api = answeringCall({ items: [{ id: 'x' }], total: 1, page: 1, pageSize: 20 });
    const read = studentCalls(api.call).list({ page: 1 });
    await expect(read).rejects.toBeInstanceOf(ApiError);
    await expect(read).rejects.toMatchObject({ body: { code: 'bad_response' } });
  });
});
