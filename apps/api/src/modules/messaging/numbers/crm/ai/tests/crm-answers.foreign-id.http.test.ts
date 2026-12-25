import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ANSWER, answersApp, answersOn, type AnswersApp, CHAT, REQ } from './crm-answers.fakes';
import { newClientChat, stored } from './crm-answers.world';

// Foreign ids on the answers routes: another person's draft, a chat the caller does not see.
describe("answers routes with an id that is not the caller's", () => {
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

  it("PATCH /crm/answers/:id of another person's draft: 403, the row untouched", async () => {
    t.answers.byId.mockResolvedValue(stored());
    const res = await t.call({
      method: 'PATCH',
      url: `/crm/answers/${ANSWER}`,
      token: 'admin',
      body: { state: 'refused' },
    });
    expect([res.statusCode, res.json().code]).toEqual([403, 'answers_not_yours']);
    expect(t.answers.setState).not.toHaveBeenCalled();
  });

  it('POST /crm/answers/draft for a chat the caller does not see: 404, nothing read', async () => {
    t.inbox.seers.mockResolvedValue(new Set());
    const res = await t.call({
      method: 'POST',
      url: '/crm/answers/draft',
      token: 'sales',
      body: { conversation_id: CHAT, request_id: REQ },
    });
    expect(res.statusCode).toBe(404);
    expect(t.chat.recent).not.toHaveBeenCalled();
  });
});
