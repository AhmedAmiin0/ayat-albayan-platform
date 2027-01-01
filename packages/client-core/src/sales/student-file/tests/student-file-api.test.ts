import { ATTENDANCE_TOTAL_KINDS } from '@ab/shared';
import { describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../../../core/http';
import { salesStudentFileCalls, studentAttendanceCalls } from '../student-file-api';

const ID = '11111111-1111-4111-8111-111111111111';
const REPORT = '22222222-2222-4222-8222-222222222222';
/** An api that is asked tells who stood in (docs/83 §5.7). */
const WITH = 'with=given_to_stand_in';
const totals = Object.fromEntries(ATTENDANCE_TOTAL_KINDS.map((kind) => [kind, 0]));
const TABLE = { month: '2026-11', months: ['2026-11'], items: [], totals, mine: true };
const SIGNED = { url: 'https://files.example/r.pdf?t=1', expires_at: '2026-11-27T11:00:00Z' };

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('sales student file calls', () => {
  it('reads the signed report url on the path of today', async () => {
    const { client, request } = clientAnswering(SIGNED);
    const calls = salesStudentFileCalls(client);
    await expect(calls.reportPdf({ studentId: ID, reportId: REPORT })).resolves.toEqual(SIGNED);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ path: `/sales/students/${ID}/reports/${REPORT}/pdf` }),
    );
  });

  it('throws bad_response for an answer without a url', async () => {
    const { client } = clientAnswering({ expires_at: SIGNED.expires_at });
    const failure = await salesStudentFileCalls(client)
      .reportPdf({ studentId: ID, reportId: REPORT })
      .catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ body: { code: 'bad_response' } });
  });

  it('reads a month of attendance on the sales path, the current month without one', async () => {
    const { client, request } = clientAnswering(TABLE);
    const calls = salesStudentFileCalls(client);
    await expect(calls.attendance({ studentId: ID, month: '2026-11' })).resolves.toEqual(TABLE);
    await calls.attendance({ studentId: ID });
    expect(request.mock.calls).toEqual([
      [expect.objectContaining({ path: `/sales/students/${ID}/attendance?month=2026-11&${WITH}` })],
      [expect.objectContaining({ path: `/sales/students/${ID}/attendance?${WITH}` })],
    ]);
  });

  it('reads the same table on the admin path', async () => {
    const { client, request } = clientAnswering(TABLE);
    const calls = studentAttendanceCalls(client);
    await expect(calls.table({ studentId: ID, month: '2026-10' })).resolves.toEqual(TABLE);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ path: `/students/${ID}/attendance?month=2026-10&${WITH}` }),
    );
  });
});
