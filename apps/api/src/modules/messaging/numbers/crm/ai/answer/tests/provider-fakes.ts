// Invented recorded responses of the provider's API, fed through the SDK's own fetch option.
import { vi } from 'vitest';
import { z } from 'zod';
import { parseJson } from '@/common/infra/http/http';
import type { AnswerAsk } from '@/modules/messaging/numbers/crm/ai/answer/answer.types';
import {
  ClaudeAnswerAdapter,
  claudeClient,
} from '@/modules/messaging/numbers/crm/ai/answer/answer.claude.adapter';

export const K1 = 'b0000000-0000-4000-8000-0000000000b1';

const JSON_HEADERS = { 'content-type': 'application/json', 'retry-after-ms': '0' };

export const reply = (body: object, stop = 'end_turn') =>
  new Response(
    JSON.stringify({
      id: 'msg_invented',
      type: 'message',
      role: 'assistant',
      model: 'claude-opus-5-6',
      content: [{ type: 'text', text: JSON.stringify(body) }],
      stop_reason: stop,
      stop_sequence: null,
      usage: { input_tokens: 120, output_tokens: 30 },
    }),
    { status: 200, headers: JSON_HEADERS },
  );

export const rawText = (text: string) =>
  new Response(
    JSON.stringify({
      id: 'msg_invented',
      type: 'message',
      role: 'assistant',
      model: 'claude-opus-5-6',
      content: [{ type: 'text', text }],
      stop_reason: 'end_turn',
      usage: { input_tokens: 5, output_tokens: 5 },
    }),
    { status: 200, headers: JSON_HEADERS },
  );

export const failure = (status: number, type: string) =>
  new Response(JSON.stringify({ type: 'error', error: { type, message: 'invented' } }), {
    status,
    headers: JSON_HEADERS,
  });

/** Never answers: only the client's timeout (or the caller's signal) ends it. */
export const hang = (_url: unknown, init?: RequestInit) =>
  new Promise<Response>((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () =>
      reject(new DOMException('aborted', 'AbortError')),
    );
  });

export const ask = (over: Partial<AnswerAsk> = {}): AnswerAsk => ({
  instructions: 'fixed rules',
  knowledge: [{ id: K1, title: 'المواعيد', body: 'نعمل من الأحد إلى الخميس.' }],
  turns: [{ from: 'client', text: 'متى تعملون؟' }],
  maxTokens: 2000,
  signal: new AbortController().signal,
  ...over,
});

type Answer = (url: unknown, init?: RequestInit) => Promise<Response>;

/** The adapter with a fake fetch; `key: null` = no key saved in the integrations page. */
export function adapterWith(answer: Answer, opts: { key?: string | null; model?: string } = {}) {
  const fetch = vi.fn(answer);
  const key = opts.key === undefined ? 'invented-test-key' : opts.key;
  const adapter = new ClaudeAnswerAdapter(
    (k) => claudeClient({ key: k, fetch, timeoutMs: 50 }),
    { read: () => key ?? undefined },
    {
      model: () =>
        opts.model === 'boom'
          ? Promise.reject(new Error('settings down'))
          : Promise.resolve(opts.model ?? ''),
    },
  );
  return { adapter, fetch };
}

const sent = z.tuple([z.unknown(), z.object({ body: z.string(), headers: z.instanceof(Headers) })]);

/** The JSON body of the first request the SDK sent. */
export const sentBody = (fetch: ReturnType<typeof vi.fn>): Record<string, unknown> => {
  const call = sent.parse(fetch.mock.calls[0]);
  return z.record(z.string(), z.unknown()).parse(parseJson(call[1].body));
};

export const sentBeta = (fetch: ReturnType<typeof vi.fn>): string | null =>
  sent.parse(fetch.mock.calls[0])[1].headers.get('anthropic-beta');
