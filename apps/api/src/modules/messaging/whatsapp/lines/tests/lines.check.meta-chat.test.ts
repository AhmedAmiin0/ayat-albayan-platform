import { afterEach, describe, expect, it } from 'vitest';
import type { HttpAnswer as Recorded } from '@ab/core';
import { LinesCheck } from '@/modules/messaging/whatsapp/lines/lines.check';
import {
  CHAT_ENV,
  LINES_RECORDED as R,
  routedFetch,
  stubEnvs,
  TWO_LINES_ENV,
} from '@/modules/messaging/whatsapp/whatsapp.lines.fakes';

// The chat line's preflight for the move from Kapso to Meta: Meta's webhook verifies the chat
// line with either app secret, and a kapso chat line still reports whether Meta is ready.

const KAPSO_BASE = 'http://127.0.0.1:4010/kapso';
const CW = `${CHAT_ENV.wabaId}/subscribed_apps`;
const CHAT_APP = { whatsapp_business_api_data: { id: 'app-chat', name: 'Ayat Chat' } };
const CHAT_SUBSCRIBED: Recorded = { status: 200, body: { data: [CHAT_APP] } };
const KAPSO = { WA_CHAT_PROVIDER: 'kapso', KAPSO_API_BASE: KAPSO_BASE, KAPSO_API_KEY: 'kapso-key' };
const NO_CHAT_SECRET = { WA_CHAT_APP_SECRET: '', WA_VERIFY_TOKEN: 'fake-verify' };

async function chatView(env: Record<string, string>, routes: Record<string, Recorded>) {
  stubEnvs({ ...TWO_LINES_ENV, ...env });
  const f = routedFetch({ [CHAT_ENV.phoneNumberId]: R.chatPhone, ...routes });
  const lines = new LinesCheck();
  const kapsoPhone = () => new Response(JSON.stringify(R.chatPhone.body));
  const onKapso = (url: string) => url.startsWith(KAPSO_BASE);
  lines.fetch = async (url, init) => (onKapso(url) ? kapsoPhone() : f.fetch(url, init));
  const [, chat] = await lines.check();
  return { chat, requests: f.requests.map((r) => r.url.split('?')[0]) };
}

afterEach(() => stubEnvs(null));

describe('meta_ready on the chat line', () => {
  it('a meta chat line without its own secret falls back on WA_APP_SECRET', async () => {
    const { chat } = await chatView(NO_CHAT_SECRET, { [CW]: CHAT_SUBSCRIBED });
    const all = { app_secret: true, verify_token: true, app_subscribed: true };
    expect(chat?.meta_ready).toEqual(all);
  });

  it('neither secret set: app_secret false', async () => {
    const env = { ...NO_CHAT_SECRET, WA_APP_SECRET: '' };
    const { chat } = await chatView(env, { [CW]: CHAT_SUBSCRIBED });
    expect(chat?.meta_ready?.app_secret).toBe(false);
  });

  it('a kapso chat line reports Meta readiness with one read-only Graph GET', async () => {
    const env = { ...KAPSO, ...NO_CHAT_SECRET };
    const { chat, requests } = await chatView(env, { [CW]: R.noneSubscribed });
    expect(chat).toMatchObject({ provider: 'kapso', subscribed_apps: null });
    const notYet = { app_secret: true, verify_token: true, app_subscribed: false };
    expect(chat?.meta_ready).toEqual(notYet);
    expect(requests).toContain(`${CHAT_ENV.base}/${CHAT_ENV.version}/${CW}`);
  });

  it('a kapso chat line without Meta ids: app_subscribed not known (null)', async () => {
    const env = { ...KAPSO, ...NO_CHAT_SECRET, WA_ACCESS_TOKEN: '', WA_CHAT_ACCESS_TOKEN: '' };
    const { chat } = await chatView(env, {});
    const unknown = { app_secret: true, verify_token: true, app_subscribed: null };
    expect(chat?.meta_ready).toEqual(unknown);
  });
});
