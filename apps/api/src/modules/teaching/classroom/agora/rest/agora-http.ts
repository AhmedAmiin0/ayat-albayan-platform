import type { ErrorTable } from '@/common/infra/http/errors';
import type { FetchLike, HttpFailure } from '@/common/infra/http/failure';
import { createHttp } from '@/common/infra/http/http';
import type { Http } from '@/common/infra/http/http.types';
import type { AgoraEnv } from '@/config/env/env.agora';
import { agoraFailureSchema } from './agora-answers.schemas';
import { AgoraError } from './agora-error';

const BASE = 'https://api.agora.io/dev/v1';

/** Under the ten seconds Agora waits for our answer to a notification, which may close a room. */
const TIMEOUT_MS = 8_000;

const NO_ANSWER = 502;
const bodyOf = (f: HttpFailure): unknown => (f.kind === 'status' ? f.body : null);
const statusOf = (f: HttpFailure): number => (f.kind === 'status' ? f.status : NO_ANSWER);
const textOf = (f: HttpFailure): string =>
  agoraFailureSchema.safeParse(bodyOf(f)).data?.message ?? 'unknown';

const ERRORS: ErrorTable<AgoraError> = {
  timeout: () => new AgoraError(504, 'timeout'),
  network: () => new AgoraError(NO_ANSWER, 'network'),
  shape: () => new AgoraError(NO_ANSWER, 'answer'),
  default: (f) => new AgoraError(statusOf(f), textOf(f)),
};

const basic = ({ customerId, customerSecret }: AgoraEnv): string =>
  `Basic ${Buffer.from(`${customerId}:${customerSecret}`).toString('base64')}`;

/** The Agora profile of the one outbound client, signed in with the account's REST key. */
export const agoraHttp = (config: AgoraEnv, transport: FetchLike | null): Http =>
  createHttp({
    name: 'agora',
    base: () => BASE,
    headers: () => Promise.resolve({ authorization: basic(config) }),
    timeoutMs: TIMEOUT_MS,
    // The account's key never follows a redirect to another host.
    redirect: 'error',
    errorBody: agoraFailureSchema,
    errors: ERRORS,
    ...(transport ? { fetch: transport } : {}),
  });
