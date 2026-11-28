import { jobApplicant, leadRow } from '@ab/shared/testing';
import { describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../../../core/http';
import { leadWriteCalls } from '../leads-api';

const LEAD_ROW = leadRow();
const ID = LEAD_ROW.id;
const APPLICANT = jobApplicant({ from_lead_id: ID });

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('lead write calls', () => {
  it('sends the status, the qualification patch and the pause on the paths of today', async () => {
    const { client, request } = clientAnswering(LEAD_ROW);
    const calls = leadWriteCalls(client);
    await expect(calls.changeStatus({ id: ID, status: 'lost' })).resolves.toEqual(LEAD_ROW);
    await calls.qualification({ id: ID, patch: { goal: null } });
    await calls.followUp({ id: ID, paused: true });
    expect(request.mock.calls).toEqual([
      [
        expect.objectContaining({
          method: 'PATCH',
          path: `/leads/${ID}/status`,
          body: { status: 'lost' },
        }),
      ],
      [
        expect.objectContaining({
          method: 'PATCH',
          path: `/leads/${ID}/qualification`,
          body: { goal: null },
        }),
      ],
      [
        expect.objectContaining({
          method: 'PATCH',
          path: `/leads/${ID}/follow-up`,
          body: { paused: true },
        }),
      ],
    ]);
  });

  it('reclassifies with no body and answers the new applicant', async () => {
    const { client, request } = clientAnswering(APPLICANT);
    await expect(leadWriteCalls(client).reclassify(ID)).resolves.toEqual(APPLICANT);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'POST', path: `/leads/${ID}/reclassify` }),
    );
  });

  it('throws bad_response for a lead with a status the catalogue does not know', async () => {
    const { client } = clientAnswering({ ...LEAD_ROW, status: 'gone' });
    const failure = await leadWriteCalls(client)
      .followUp({ id: ID, paused: false })
      .catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ body: { code: 'bad_response' } });
  });
});
