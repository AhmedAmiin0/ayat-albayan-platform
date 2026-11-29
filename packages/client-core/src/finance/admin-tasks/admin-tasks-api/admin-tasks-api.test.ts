import { describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../../../core/http';
import { adminTaskCalls } from './admin-tasks-api';

const ID = '5a000000-0000-4000-8000-000000000001';
const task = {
  id: ID,
  kind: 'subscription_unpaid',
  subject_type: 'subscription',
  subject_id: ID,
  student: null,
  title: null,
  due_at: null,
  done_at: '2026-11-02T09:00:00Z',
  created_at: '2026-11-01T09:00:00Z',
};

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('adminTaskCalls', () => {
  it('reads the open tasks', async () => {
    const page = { items: [task], total: 1, page: 1, pageSize: 50 };
    const { client, request } = clientAnswering(page);
    await expect(adminTaskCalls(client).list({ open: 'true', pageSize: 50 })).resolves.toEqual(
      page,
    );
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ path: '/admin-tasks?open=true&pageSize=50' }),
    );
  });

  it('marks one done', async () => {
    const { client, request } = clientAnswering(task);
    await expect(adminTaskCalls(client).done(ID)).resolves.toEqual(task);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'POST', path: `/admin-tasks/${ID}/done` }),
    );
  });

  it('refuses a done answer that is not a task', async () => {
    const { client } = clientAnswering({ ok: true });
    const failure = await adminTaskCalls(client)
      .done(ID)
      .catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ body: { code: 'bad_response' } });
  });
});
