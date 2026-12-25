import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ANSWER, answersApp, answersOn, type AnswersApp, USERS } from './crm-answers.fakes';
import { newClientChat, stored, TEXT } from './crm-answers.world';

const counts = {
  drafts: 4,
  sent: 2,
  changed: 1,
  refused: 1,
  handed_over: 3,
  tokens_in: 900,
  tokens_out: 120,
};

describe('use, trial and state of the answers', () => {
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

  it('GET /crm/answers/use: one UTC month of counts, no names', async () => {
    t.answers.use.mockResolvedValue(counts);
    const res = await t.call({ method: 'GET', url: '/crm/answers/use?month=2026-11' });
    expect(res.json()).toEqual({ month: '2026-11', ...counts });
    expect(t.answers.use).toHaveBeenCalledWith(
      '2026-11-01T00:00:00.000Z',
      '2026-12-01T00:00:00.000Z',
    );
  });

  it('GET /crm/answers/use without a month: the server month, zeros when empty', async () => {
    t.answers.use.mockResolvedValue(null);
    const res = await t.call({ method: 'GET', url: '/crm/answers/use' });
    expect(res.json()).toMatchObject({ drafts: 0, tokens_in: 0 });
    expect(res.json().month).toMatch(/^\d{4}-\d{2}$/);
  });

  it('POST /crm/answers/try: the knowledge only, no chat read, recorded as a trial', async () => {
    const res = await t.call({
      method: 'POST',
      url: '/crm/answers/try',
      body: { question: 'هل الحلقة التجريبية مجانية؟' },
    });
    expect(res.json()).toMatchObject({ kind: 'draft', text: TEXT.body });
    expect(t.chat.recent).not.toHaveBeenCalled();
    expect(t.answers.add).toHaveBeenCalledWith(
      expect.objectContaining({ mode: 'try', conversationId: null }),
    );
  });

  it('PATCH /crm/answers/:id by the person who asked: 204, audited', async () => {
    t.answers.byId.mockResolvedValue(stored());
    const res = await t.call({
      method: 'PATCH',
      url: `/crm/answers/${ANSWER}`,
      token: 'sales',
      body: { state: 'changed' },
    });
    expect(res.statusCode).toBe(204);
    expect(t.answers.setState).toHaveBeenCalledWith(ANSWER, 'changed');
    expect(t.audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'answer_state', actorId: USERS.sales.id }),
    );
  });

  it('PATCH by someone else is 403; a hand-over or a missing row is 404', async () => {
    t.answers.byId.mockResolvedValue(stored());
    const other = await t.call({
      method: 'PATCH',
      url: `/crm/answers/${ANSWER}`,
      token: 'teacher',
      body: { state: 'sent' },
    });
    expect([other.statusCode, other.json().code]).toEqual([403, 'answers_not_yours']);
    t.answers.byId.mockResolvedValue(stored({ state: 'handed_over' }));
    const over = await t.call({
      method: 'PATCH',
      url: `/crm/answers/${ANSWER}`,
      token: 'sales',
      body: { state: 'sent' },
    });
    expect(over.statusCode).toBe(404);
    t.answers.byId.mockResolvedValue(stored({ mode: 'try' }));
    const trial = await t.call({
      method: 'PATCH',
      url: `/crm/answers/${ANSWER}`,
      token: 'sales',
      body: { state: 'sent' },
    });
    expect(trial.statusCode).toBe(404);
    expect(t.answers.setState).not.toHaveBeenCalled();
  });
});
