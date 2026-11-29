import { describe, expect, it } from 'vitest';
import { answeringCall } from '../core/http/testing/answering-call';
import { replyConfirm } from './reply-confirm';

const ID = 'a1000000-0000-4000-8000-000000000003';
const MOVED = { id: ID, starts_at: '2099-10-04T14:00:00.000Z', status: 'confirmed' };

function confirmWith(answer: unknown) {
  const api = answeringCall(answer);
  return { api, confirm: replyConfirm(api.call) };
}

describe('replyConfirm', () => {
  it('sales confirms on the sales lesson route and gets the moved lesson', async () => {
    const { api, confirm } = confirmWith(MOVED);
    await expect(confirm({ lessonId: ID, route: 'sales' })).resolves.toEqual(MOVED);
    expect(api.writes()).toEqual([{ method: 'POST', path: `/sales/lessons/${ID}/confirm` }]);
  });

  it('an admin confirms on the lesson route, whose answer is the full lesson view', async () => {
    const { api, confirm } = confirmWith(MOVED);
    await expect(confirm({ lessonId: ID, route: 'admin' })).rejects.toThrow();
    expect(api.writes()).toEqual([{ method: 'POST', path: `/lessons/${ID}/confirm` }]);
  });

  it('refuses a sales answer that is not the moved lesson', async () => {
    const { confirm } = confirmWith({ id: 'l-1', status: 'confirmed' });
    await expect(confirm({ lessonId: ID, route: 'sales' })).rejects.toThrow();
  });
});
