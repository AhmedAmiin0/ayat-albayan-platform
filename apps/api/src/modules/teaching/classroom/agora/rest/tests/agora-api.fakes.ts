// A transport that answers as Agora's REST API does and keeps what was sent (test-only).
import { answering } from '@/common/infra/http/http.fakes';
import { AGORA } from '@/modules/teaching/classroom/agora/agora.fakes';
import { AgoraApi } from '@/modules/teaching/classroom/agora/rest';

export const answer = (status: number, body: object | string = {}): Response =>
  new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });

const jsonOf = (body: RequestInit['body']): unknown =>
  JSON.parse(typeof body === 'string' ? body : '{}');

export function apiAnswering(res: () => Response, config: typeof AGORA | null = AGORA) {
  const http = answering(res);
  const sent = () =>
    http.calls.map(([url, init]) => ({
      url,
      method: init.method,
      auth: new Headers(init.headers).get('authorization'),
      body: jsonOf(init.body),
    }));
  return { api: new AgoraApi(config, http), sent };
}
