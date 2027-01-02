import { describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../../../core/http';
import { teacherStudentFileCalls } from '../teacher-student-api';

const ID = '11111111-1111-4111-8111-111111111111';
/** An api that is asked tells who stood in (docs/83 §5.7). */
const WITH = 'with=given_to_stand_in';
const totals = {
  held: 0,
  late: 0,
  absent: 0,
  excused: 0,
  cancelled_by_teacher: 0,
  cancelled_by_admin: 0,
  rescheduled: 0,
  unmarked: 0,
};
const TABLE = { month: '2026-11', months: ['2026-11'], items: [], totals, mine: true };
const HEAD = {
  id: ID,
  code: 'AB-0001',
  name: 'طالب',
  status: 'active',
  course: null,
  upcoming: [],
};

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('teacher student file calls', () => {
  it('reads the head on the path of today', async () => {
    const { client, request } = clientAnswering(HEAD);
    await expect(teacherStudentFileCalls(client).head(ID)).resolves.toEqual(HEAD);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ path: `/teachers/me/students/${ID}?with=given_to_stand_in` }),
    );
  });

  it('reads one month, or the current one without a month', async () => {
    const { client, request } = clientAnswering(TABLE);
    const calls = teacherStudentFileCalls(client);
    const log = `/teachers/me/students/${ID}/attendance`;
    await expect(calls.attendance({ studentId: ID, month: '2026-11' })).resolves.toEqual(TABLE);
    await calls.attendance({ studentId: ID, month: undefined });
    expect(request.mock.calls).toEqual([
      [expect.objectContaining({ path: `${log}?month=2026-11&with=given_to_stand_in%2Creports_left` })],
      [expect.objectContaining({ path: `${log}?with=given_to_stand_in%2Creports_left` })],
    ]);
  });

  it('never hands on a price', async () => {
    const { client } = clientAnswering({ ...HEAD, price: 100 });
    await expect(teacherStudentFileCalls(client).head(ID)).resolves.toEqual(HEAD);
  });

  it('throws bad_response for a head without a status', async () => {
    const { client } = clientAnswering({ ...HEAD, status: undefined });
    const failure = await teacherStudentFileCalls(client)
      .head(ID)
      .catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ body: { code: 'bad_response' } });
  });
});
