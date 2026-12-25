import Anthropic from '@anthropic-ai/sdk';
import { Inject, Injectable } from '@nestjs/common';
import type { AnswerPort } from './answer.port';
import type { AnswerFailure } from './answer.schemas';
import type { AnswerAsk, AnswerResult } from './answer.types';
import { wireReply } from './wire/wire-reply';
import { wireRequest } from './wire/wire-request';

/** The model drafts are written with unless the model setting names another. */
const ANSWER_MODEL = 'claude-opus-5-6';

/** Per attempt; one retry, so a call ends within 45 s with the backoff (the draft's deadline). */
const TIMEOUT_MS = 20_000;

type Fetch = (url: string | URL | Request, init?: RequestInit) => Promise<Response>;
type Client = Pick<Anthropic, 'beta'>;
type ClaudeFactory = (key: string) => Client;
export const CLAUDE_FACTORY = Symbol('CLAUDE_FACTORY');

/** One client per key; `fetch` and `timeoutMs` are for the contract tests only. */
export const claudeClient = (o: { key: string; fetch?: Fetch; timeoutMs?: number }): Client =>
  new Anthropic({
    apiKey: o.key,
    maxRetries: 1,
    timeout: o.timeoutMs ?? TIMEOUT_MS,
    ...(o.fetch ? { fetch: o.fetch } : {}),
  });

type ErrorClass = abstract new (...args: never[]) => Error;

/** Most specific first: a timeout is a connection error and 529 is a server error. */
const FAILURES: readonly (readonly [ErrorClass, AnswerFailure])[] = [
  [Anthropic.APIUserAbortError, 'timeout'],
  [Anthropic.APIConnectionTimeoutError, 'timeout'],
  [Anthropic.APIConnectionError, 'unreachable'],
  [Anthropic.AuthenticationError, 'bad_key'],
  [Anthropic.PermissionDeniedError, 'bad_key'],
  [Anthropic.BadRequestError, 'bad_answer'],
  [Anthropic.NotFoundError, 'bad_answer'],
  [Anthropic.RateLimitError, 'busy'],
  [Anthropic.InternalServerError, 'busy'],
];

const failureOf = (e: unknown): AnswerFailure =>
  FAILURES.find(([kind]) => e instanceof kind)?.[1] ?? 'unreachable';

interface KeySource {
  read(): string | undefined;
}
interface ModelSource {
  model(): Promise<string>;
}
export const ANSWER_KEY = Symbol('ANSWER_KEY');
export const ANSWER_MODEL_SOURCE = Symbol('ANSWER_MODEL_SOURCE');

/** The one file that speaks to the provider; nothing of its SDK leaves it. */
@Injectable()
export class ClaudeAnswerAdapter implements AnswerPort {
  private cached: { key: string; client: Client } | null = null;

  constructor(
    @Inject(CLAUDE_FACTORY) private readonly factory: ClaudeFactory,
    @Inject(ANSWER_KEY) private readonly key: KeySource,
    @Inject(ANSWER_MODEL_SOURCE) private readonly models: ModelSource,
  ) {}

  async ask(input: AnswerAsk): Promise<AnswerResult> {
    const key = this.key.read();
    if (!key) return { kind: 'failed', failure: 'missing_key' };
    try {
      const model = (await this.models.model()) || ANSWER_MODEL;
      const message = await this.client(key).beta.messages.create(wireRequest(input, model), {
        signal: input.signal,
      });
      return wireReply(message);
    } catch (e) {
      return { kind: 'failed', failure: failureOf(e) };
    }
  }

  private client(key: string): Client {
    this.cached = this.cached?.key === key ? this.cached : { key, client: this.factory(key) };
    return this.cached.client;
  }
}
