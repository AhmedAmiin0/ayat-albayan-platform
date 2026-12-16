import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { numbersApp } from '@/modules/messaging/numbers/test-app';
import { TeacherChatService } from '@/modules/messaging/numbers/teacher-chat/teacher-chat.service';

// GET / PUT /admin/teacher-chat through the real guards; the service is spied on.
const ID = 'a0000000-0000-4000-8000-0000000000aa';
const VIEW = { mode: 'app', number_id: null, ref_ready: true, numbers: [] };

describe('/admin/teacher-chat', () => {
  let t: Awaited<ReturnType<typeof numbersApp>>;
  let chats: TeacherChatService;
  beforeAll(async () => {
    t = await numbersApp();
    chats = t.app.get(TeacherChatService);
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(chats, 'view').mockResolvedValue({ ...VIEW, mode: 'app' });
    vi.spyOn(chats, 'save').mockResolvedValue({ ...VIEW, mode: 'whatsapp' });
  });

  it('the admin reads the view and saves a mode with its number', async () => {
    expect((await t.call({ method: 'GET', url: '/admin/teacher-chat' })).json()).toEqual(VIEW);
    const body = { mode: 'whatsapp', number_id: ID };
    const res = await t.call({ method: 'PUT', url: '/admin/teacher-chat', body });
    expect(res.statusCode).toBe(200);
    expect(chats.save).toHaveBeenCalledWith(body, 'a0000000-0000-4000-8000-000000000001');
  });

  it('a bad body is 400; a teacher or a salesperson is 403; nothing saved', async () => {
    const bad = await t.call({
      method: 'PUT',
      url: '/admin/teacher-chat',
      body: { mode: 'sms', number_id: null },
    });
    expect(bad.statusCode).toBe(400);
    for (const token of ['teacher', 'sales']) {
      expect(
        (
          await t.call({
            method: 'PUT',
            url: '/admin/teacher-chat',
            token,
            body: { mode: 'app', number_id: null },
          })
        ).statusCode,
      ).toBe(403);
      expect((await t.call({ method: 'GET', url: '/admin/teacher-chat', token })).statusCode).toBe(
        403,
      );
    }
    expect(chats.save).not.toHaveBeenCalled();
  });
});
