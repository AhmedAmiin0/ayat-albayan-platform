import { describe, expect, it, vi } from 'vitest';
import { callWith } from '../../../../core/http';
import { familyRequestCalls } from '..';

const ID = '00000000-0000-4000-8000-000000000001';

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('familyRequestCalls (R-SCH-08)', () => {
  it('reads the waiting family requests', async () => {
    const { client, request } = clientAnswering([]);
    await expect(familyRequestCalls(client).pending()).resolves.toEqual([]);
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ path: '/family-requests' }));
  });

  it('refuses a waiting row whose ids are not uuids', async () => {
    const { client } = clientAnswering([{ id: 'p1', lesson_id: 'l1' }]);
    await expect(familyRequestCalls(client).pending()).rejects.toThrow();
  });

  it('approves the asked time with an empty body', async () => {
    const { client, request } = clientAnswering(null);
    await expect(familyRequestCalls(client).approve({ id: ID }, {})).rejects.toThrow();
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'POST', path: `/family-requests/${ID}/approve`, body: {} }),
    );
  });

  it('declines with the note the family reads, and refuses an answer that is not a lesson', async () => {
    const { client, request } = clientAnswering({ id: ID });
    const body = { note: 'لا يتوفر وقت آخر' };
    await expect(familyRequestCalls(client).reject({ id: ID }, body)).rejects.toThrow();
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'POST', path: `/family-requests/${ID}/reject`, body }),
    );
  });
});
