// A transport that answers as Agora's REST API does and keeps what was sent (test-only).
import type { FetchLike } from '@/common/infra/http/failure';
import { AGORA } from '@/modules/teaching/classroom/agora/agora.fakes';
import { AgoraApi } from '@/modules/teaching/classroom/agora/rest';

export const answer = (status: number, body: object | string = {}): Response =>
  new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });

const jsonOf = (body: RequestInit['body']): unknown =>
  JSON.parse(typeof body === 'string' ? body : '{}');

type Answer = (body: unknown) => Response;

export function apiAnswering(res: Answer, config: typeof AGORA | null = AGORA) {
  const calls: [string, RequestInit][] = [];
  const http: FetchLike = (url, init) => {
    calls.push([url, init]);
    return Promise.resolve(res(jsonOf(init.body)));
  };
  const sent = () =>
    calls.map(([url, init]) => ({
      url,
      method: init.method,
      auth: new Headers(init.headers).get('authorization'),
      body: jsonOf(init.body),
    }));
  return { api: new AgoraApi(config, http), sent };
}
