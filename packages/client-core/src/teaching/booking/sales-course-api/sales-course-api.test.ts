import { describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../../../core/http';
import { adminCourseCalls, salesCourseCalls } from './sales-course-api';

const STUDENT = 'c0000000-0000-4000-8000-000000000001';
const SUB = '11111111-1111-4111-8111-111111111111';
const VIEW = {
  student: {
    id: STUDENT,
    code: 'AB-0001',
    name: 'S',
    tz: 'Asia/Riyadh',
    program: 'quran',
    teacher_gender_pref: null,
    teacher_id: null,
  },
  subscription: null,
  perWeek: null,
  blocked: 'subscription_required',
};
const CHANGE = {
  subscriptionId: SUB,
  byday: [2],
  startTimeLocal: '17:00',
  startsOn: '2026-12-01',
  startsAt: '2026-12-01T15:00:00Z',
};

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('the assistant course calls (R-ASST-01)', () => {
  it('reads the wizard view by the student id', async () => {
    const { client, request } = clientAnswering(VIEW);
    await expect(salesCourseCalls(client).view(STUDENT)).resolves.toEqual(VIEW);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ path: `/sales/booking/course?studentId=${STUDENT}` }),
    );
  });

  it('reads the same view for staff who book under the booking base', async () => {
    const { client, request } = clientAnswering(VIEW);
    await expect(adminCourseCalls(client).view(STUDENT)).resolves.toEqual(VIEW);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ path: `/booking/course?studentId=${STUDENT}` }),
    );
  });

  it('throws bad_response for a view with a block reason it does not know', async () => {
    const { client } = clientAnswering({ ...VIEW, blocked: 'unpaid' });
    const failure = await salesCourseCalls(client)
      .view(STUDENT)
      .catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ body: { code: 'bad_response' } });
  });

  it('POSTs her change check to her own route', async () => {
    const check = { conflicts: [], remaining: 6, endsOn: '2027-01-30' };
    const { client, request } = clientAnswering(check);
    await expect(salesCourseCalls(client).check(CHANGE)).resolves.toEqual(check);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'POST',
        path: '/sales/booking/course/change/check',
        body: CHANGE,
      }),
    );
  });

  it('PUTs the draft and answers whether it was kept or booked', async () => {
    const saved = { state: 'draft', saved_at: '2026-11-27T10:00:00Z' };
    const { client, request } = clientAnswering(saved);
    const body = {
      studentIds: [STUDENT],
      kind: 'package' as const,
      package: '8' as const,
      teacherId: SUB,
      byday: [2],
      startTimeLocal: '17:00',
      tz: 'Asia/Riyadh',
      durationMin: 45 as const,
      startsOn: '2026-12-01',
      startsAt: '2026-12-01T14:00:00Z',
    };
    await expect(salesCourseCalls(client).draft(body)).resolves.toEqual(saved);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'PUT',
        path: '/sales/booking/course/draft',
        body: expect.anything(),
      }),
    );
  });

  it('POSTs the change with its retry key', async () => {
    const result = { subscriptionId: SUB, ruleIds: [SUB], endsOn: null };
    const { client, request } = clientAnswering(result);
    const body = { ...CHANGE, clientRequestId: SUB };
    await expect(salesCourseCalls(client).change(body)).resolves.toEqual(result);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'POST', path: '/sales/booking/course/change', body }),
    );
  });
});
