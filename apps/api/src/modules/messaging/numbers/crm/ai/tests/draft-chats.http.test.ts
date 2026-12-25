import type { Permission } from '@ab/catalog';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PermissionResolver } from '@/common/auth/permissions';
import { answersApp, answersOn, type AnswersApp, CHAT, REQ, type Token } from './crm-answers.fakes';
import { newClientChat } from './crm-answers.world';

const draft = (token: Token = 'sales') => ({
  method: 'POST',
  url: '/crm/answers/draft',
  token,
  body: { conversation_id: CHAT, request_id: REQ },
});

/** Sales hold inbox.ai_suggest without inbox.send: the custom-role case. */
const suggestOnly: PermissionResolver = async (u) => {
  const keys: Permission[] = ['inbox.read', 'inbox.ai_suggest'];
  return u.role === 'sales' ? keys : [];
};

describe('POST /crm/answers/draft: whose chat, for whom', () => {
  let t: AnswersApp;
  beforeAll(async () => {
    t = await answersApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    answersOn(t);
    newClientChat(t);
  });

  it.each(['family', 'student', 'teacher', 'applicant', 'unknown'])(
    'a %s chat is 409 answers_not_for_this_chat and nothing leaves the server',
    async (kind) => {
      t.chat.kind.mockResolvedValue(kind);
      const res = await t.call(draft());
      expect([res.statusCode, res.json().code]).toEqual([409, 'answers_not_for_this_chat']);
      expect(t.chat.recent).not.toHaveBeenCalled();
      expect(t.provider.calls).toHaveLength(0);
    },
  );

  it('with families allowed, a family chat gets a draft and a student chat still does not', async () => {
    answersOn(t, { crm_answers_families: true });
    t.chat.kind.mockResolvedValue('family');
    expect((await t.call(draft())).statusCode).toBe(200);
    t.chat.kind.mockResolvedValue('student');
    expect((await t.call(draft())).statusCode).toBe(409);
  });

  it('a chat the caller does not see is 404, never 403, and nothing is read', async () => {
    t.inbox.seers.mockResolvedValue(new Set());
    const res = await t.call(draft());
    expect([res.statusCode, res.json().code]).toEqual([404, 'conversation_not_found']);
    expect(t.chat.kind).not.toHaveBeenCalled();
    expect(t.provider.calls).toHaveLength(0);
  });

  it.each(['assistant', 'guardian'] as const)('%s: 403 and nothing is read', async (token) => {
    expect((await t.call(draft(token))).statusCode).toBe(403);
    expect(t.inbox.seers).not.toHaveBeenCalled();
  });

  it('a teacher writes drafts only in a chat she sees', async () => {
    expect((await t.call(draft('teacher'))).statusCode).toBe(200);
    t.inbox.seers.mockResolvedValue(new Set());
    expect((await t.call(draft('teacher'))).statusCode).toBe(404);
  });

  it('no token: 401', async () => {
    const res = await t.app.inject({ method: 'POST', url: '/crm/answers/draft', payload: {} });
    expect(res.statusCode).toBe(401);
  });
});

describe('POST /crm/answers/draft: the suggestion right alone does not let one write', () => {
  let t: AnswersApp;
  beforeAll(async () => {
    t = await answersApp(suggestOnly);
  });
  afterAll(() => t.app.close());

  it('without inbox.send: 403 and nothing is read', async () => {
    answersOn(t);
    newClientChat(t);
    expect((await t.call(draft())).statusCode).toBe(403);
    expect(t.chat.kind).not.toHaveBeenCalled();
  });
});
