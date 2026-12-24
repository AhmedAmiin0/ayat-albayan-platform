import { leadRow } from '@ab/shared/testing';
import { describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../../../core/http';
import { salesAssignCalls } from '../assign-api';

const PERSON = { id: '11111111-1111-4111-8111-111111111111', name: 'سارة', open_leads: 1 };

const LEAD = '22222222-2222-4222-8222-222222222222';

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('sales assign calls', () => {
  it('reads the salespeople on the path of today', async () => {
    const { client, request } = clientAnswering([PERSON]);
    await expect(salesAssignCalls(client).people()).resolves.toEqual([PERSON]);
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ path: '/sales/people' }));
  });

  it('posts the spread of ownerless leads with no body', async () => {
    const { client, request } = clientAnswering({ assigned: 4 });
    await expect(salesAssignCalls(client).assignUnassigned()).resolves.toEqual({ assigned: 4 });
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'POST', path: '/leads/assign-unassigned' }),
    );
  });

  it('never hands on a phone the contract does not name', async () => {
    const { client } = clientAnswering([{ ...PERSON, phone: '+966500000000' }]);
    await expect(salesAssignCalls(client).people()).resolves.toEqual([PERSON]);
  });

  it('throws bad_response for a person row without a name', async () => {
    const { client } = clientAnswering([{ ...PERSON, name: undefined }]);
    const failure = await salesAssignCalls(client)
      .people()
      .catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ body: { code: 'bad_response' } });
  });

  it('posts a lead to a salesperson, and null to take it back', async () => {
    const lead = leadRow({ id: LEAD, assigned_to: PERSON.id });
    const { client, request } = clientAnswering(lead);
    const calls = salesAssignCalls(client);
    await expect(calls.assign({ leadId: LEAD, profileId: PERSON.id })).resolves.toEqual(lead);
    await calls.assign({ leadId: LEAD, profileId: null });
    expect(request.mock.calls).toEqual([
      [
        expect.objectContaining({
          method: 'POST',
          path: `/leads/${LEAD}/assign`,
          body: { profileId: PERSON.id },
        }),
      ],
      [
        expect.objectContaining({
          method: 'POST',
          path: `/leads/${LEAD}/assign`,
          body: { profileId: null },
        }),
      ],
    ]);
  });
});
