import { describe, expect, it } from 'vitest';
import { answeringCall } from '../../../core/http/testing/answering-call';
import { googleMapCalls } from '../google-map-api';

const ID = '5d1e2f3a-4b5c-4d6e-8f70-8192a3b4c5d6';
const FOLDER = '1AbCdEfGhIjKlMnOpQrStUv';

describe('google sync mapping calls', () => {
  it('reads the teachers, the students and the calendar owner on the paths of today', async () => {
    const api = answeringCall([]);
    const calls = googleMapCalls(api.call);
    await expect(calls.teachers()).resolves.toEqual([]);
    await expect(calls.students({ q: 'AB-0002' })).resolves.toEqual([]);
    await expect(calls.calendarOwner({ id: ID })).rejects.toMatchObject({
      body: { code: 'bad_response' },
    });
    expect(api.reads().map((sent) => sent.path)).toEqual([
      '/admin/google/teachers',
      '/admin/google/students?q=AB-0002',
      `/admin/google/teachers/${ID}/calendar-owner`,
    ]);
  });

  it('sends the mapping changes with their bodies', async () => {
    const api = answeringCall([]);
    const calls = googleMapCalls(api.call);
    const files = { folder_id: FOLDER, attendance_sheet_id: null };
    await expect(calls.setTeacher({ id: ID }, { calendar_id: null })).resolves.toEqual([]);
    await Promise.allSettled([
      calls.setCalendarOwner({ id: ID }, { owner: 'platform' }),
      calls.setStudent({ id: ID }, files),
      calls.unsetStudent({ id: ID }),
    ]);
    expect(api.writes().map(({ method, path, body }) => [method, path, body])).toEqual([
      ['PUT', `/admin/google/teachers/${ID}`, { calendar_id: null }],
      ['PUT', `/admin/google/teachers/${ID}/calendar-owner`, { owner: 'platform' }],
      ['PUT', `/admin/google/students/${ID}`, files],
      ['DELETE', `/admin/google/students/${ID}`, undefined],
    ]);
  });
});
