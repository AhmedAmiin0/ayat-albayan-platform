import { HttpException } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ANSWER,
  answersApp,
  answersOn,
  type AnswersApp,
  CHAT,
  K1,
  REQ,
  USERS,
} from './crm-answers.fakes';
import { msg, newClientChat, stored, TEXT } from './crm-answers.world';

const draft = (token: 'admin' | 'sales' | 'teacher' = 'sales', request = REQ) => ({
  method: 'POST',
  url: '/crm/answers/draft',
  token,
  body: { conversation_id: CHAT, request_id: request },
});

describe('POST /crm/answers/draft', () => {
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

  it('a new client chat: a draft with its source titles, the text recorded as shown', async () => {
    const res = await t.call(draft());
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({
      kind: 'draft',
      id: ANSWER,
      text: TEXT.body,
      sources: [{ id: K1, title: TEXT.title }],
    });
    expect(t.answers.add).toHaveBeenCalledWith(
      expect.objectContaining({ mode: 'draft', state: 'shown', askedBy: USERS.sales.id }),
    );
  });

  it('section off: 404 and nothing is read or sent', async () => {
    answersOn(t, { crm_ai_enabled: false });
    const res = await t.call(draft());
    expect([res.statusCode, res.json().code]).toEqual([404, 'crm_section_off']);
    expect(t.chat.recent).not.toHaveBeenCalled();
    expect(t.provider.calls).toHaveLength(0);
  });

  it('drafts switched off: 409 answers_mode_off', async () => {
    answersOn(t, { crm_answers_mode: 'off' });
    const res = await t.call(draft());
    expect([res.statusCode, res.json().code]).toEqual([409, 'answers_mode_off']);
    expect(t.provider.calls).toHaveLength(0);
  });

  it('the same request id answers the stored reply, without a second call', async () => {
    t.answers.byRequest.mockResolvedValue(stored());
    const res = await t.call(draft());
    expect(res.json()).toMatchObject({ kind: 'draft', id: ANSWER, text: TEXT.body });
    expect(t.provider.calls).toHaveLength(0);
    expect(t.answers.add).not.toHaveBeenCalled();
  });

  it("another person's request id is 409 answers_request_reused", async () => {
    t.answers.byRequest.mockResolvedValue(stored({ asked_by: USERS.admin.id }));
    const res = await t.call(draft());
    expect([res.statusCode, res.json().code]).toEqual([409, 'answers_request_reused']);
  });

  it('records no client text in the audit, only what happened', async () => {
    await t.call(draft());
    const entry = JSON.stringify(t.audit.record.mock.calls);
    expect(entry).toContain('answer_draft');
    expect(entry).not.toContain('هل الحلقة');
    expect(entry).not.toContain(TEXT.body);
  });

  it('one running draft per person and chat: a second at once is 409 answers_draft_running', async () => {
    let release = (): void => undefined;
    const slow = new Promise<void>((done) => {
      release = done;
    });
    const ask = t.provider.ask.bind(t.provider);
    vi.spyOn(t.provider, 'ask').mockImplementationOnce(async (input) => {
      await slow;
      return ask(input);
    });
    const first = t.call(draft());
    await vi.waitFor(() => expect(t.provider.ask).toHaveBeenCalled());
    const second = await t.call(draft('sales', '6f0c2a52-8a54-4f7b-9f0e-1b2c3d4e5f61'));
    expect([second.statusCode, second.json().code]).toEqual([409, 'answers_draft_running']);
    release();
    expect((await first).statusCode).toBe(200);
  });

  it('the same request id on two chats at once calls the provider once', async () => {
    let release = (): void => undefined;
    const slow = new Promise<void>((done) => {
      release = done;
    });
    const ask = t.provider.ask.bind(t.provider);
    vi.spyOn(t.provider, 'ask').mockImplementationOnce(async (input) => {
      await slow;
      return ask(input);
    });
    const first = t.call(draft());
    await vi.waitFor(() => expect(t.provider.ask).toHaveBeenCalled());
    const other = { conversation_id: 'c0000000-0000-4000-8000-0000000000c2', request_id: REQ };
    const second = await t.call({ ...draft(), body: other });
    expect([second.statusCode, second.json().code]).toEqual([409, 'answers_draft_running']);
    release();
    await first;
    expect(t.provider.calls).toHaveLength(1);
  });

  it('the per-minute limit answers 429 before anything is read', async () => {
    t.limit.takeOrThrow.mockRejectedValueOnce(
      new HttpException({ code: 'too_many_requests', message: 'too_many_requests' }, 429),
    );
    const res = await t.call(draft());
    expect([res.statusCode, res.json().code]).toEqual([429, 'too_many_requests']);
    expect(t.chat.recent).not.toHaveBeenCalled();
  });

  it('sends the last text turns only, masked, and the texts found for the question', async () => {
    newClientChat(t, [msg('رقمي 0501234567 هل الحلقة التجريبية مجانية؟'), msg('مرحبا')]);
    await t.call(draft());
    expect(t.provider.calls[0]?.turns).toEqual([
      { from: 'client', text: 'مرحبا' },
      { from: 'client', text: 'رقمي ••• هل الحلقة التجريبية مجانية؟' },
    ]);
    expect(t.provider.calls[0]?.knowledge).toEqual([TEXT]);
    expect(t.knowledge.find).toHaveBeenCalledWith(expect.not.stringContaining('0501234567'), 3);
  });
});
