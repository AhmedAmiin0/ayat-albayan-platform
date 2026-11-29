import { describe, expect, it, vi } from 'vitest';
import { callWith } from '../../../../core/http';
import { lessonActionCalls } from '..';

const LESSON = '00000000-0000-4000-8000-000000000001';

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('lessonActionCalls (R-SCH-03, R-SCH-07, R-SCH-08)', () => {
  it('confirms the lesson by its id, without a body', async () => {
    const { client, request } = clientAnswering({ id: 'x' });
    await expect(lessonActionCalls(client).confirm({ id: LESSON })).rejects.toThrow();
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'POST', path: `/lessons/${LESSON}/confirm` }),
    );
  });

  it('sends the outcome as the body', async () => {
    const { client, request } = clientAnswering(null);
    const body = { event: 'complete' } as const;
    await expect(lessonActionCalls(client).status({ id: LESSON }, body)).rejects.toThrow();
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'POST', path: `/lessons/${LESSON}/status`, body }),
    );
  });

  it('cancels and answers the cancelled lessons', async () => {
    const { client, request } = clientAnswering([]);
    const body = { scope: 'rule', by: 'admin', reason: 'سفر' } as const;
    await expect(lessonActionCalls(client).cancel({ id: LESSON }, body)).resolves.toEqual([]);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'POST', path: `/lessons/${LESSON}/cancel`, body }),
    );
  });

  it('refuses a cancel answer that is not a list', async () => {
    const { client } = clientAnswering({});
    const body = { scope: 'one', by: 'teacher', reason: 'سفر' } as const;
    await expect(lessonActionCalls(client).cancel({ id: LESSON }, body)).rejects.toThrow();
  });
});
