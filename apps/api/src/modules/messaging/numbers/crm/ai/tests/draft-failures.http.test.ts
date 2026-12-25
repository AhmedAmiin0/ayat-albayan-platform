import { Logger } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { answersApp, answersOn, type AnswersApp, CHAT, REQ } from './crm-answers.fakes';
import { msg, newClientChat } from './crm-answers.world';

const call = (t: AnswersApp) =>
  t.call({
    method: 'POST',
    url: '/crm/answers/draft',
    token: 'sales',
    body: { conversation_id: CHAT, request_id: REQ },
  });

describe('POST /crm/answers/draft: the provider or its key fails', () => {
  let t: AnswersApp;
  const lines: string[] = [];
  beforeAll(async () => {
    t = await answersApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    lines.length = 0;
    for (const level of ['log', 'warn', 'error'] as const) {
      vi.spyOn(Logger.prototype, level).mockImplementation((m: unknown) => {
        lines.push(String(m));
      });
    }
    answersOn(t);
    newClientChat(t, [msg('رقمي 0501234567 هل الحلقة التجريبية مجانية؟')]);
  });

  it.each([
    ['missing_key', 409, 'answers_key_missing'],
    ['bad_key', 409, 'answers_key_bad'],
    ['busy', 503, 'answers_provider_busy'],
    ['timeout', 503, 'answers_provider_timeout'],
    ['unreachable', 503, 'answers_provider_unreachable'],
    ['bad_answer', 503, 'answers_bad_answer'],
  ] as const)('%s: %i %s, nothing recorded, no second call', async (failure, status, code) => {
    t.provider.next = { kind: 'failed', failure };
    const res = await call(t);
    expect([res.statusCode, res.json().code]).toEqual([status, code]);
    expect(t.provider.calls).toHaveLength(1);
    expect(t.answers.add).not.toHaveBeenCalled();
  });

  it('the log carries the kind only: no text, no phone, no key', async () => {
    t.provider.next = { kind: 'failed', failure: 'busy' };
    await call(t);
    expect(lines.some((l) => l.includes('busy'))).toBe(true);
    const all = lines.join('\n');
    for (const secret of ['0501234567', 'مجانية', 'invented-key', CHAT]) {
      expect(all).not.toContain(secret);
    }
  });
});
