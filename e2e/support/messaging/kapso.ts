import { lineCheckViewSchema, type LineCheckView } from '@ab/shared';
import type { WaProvider } from '@ab/catalog';
import { expect, type Page } from '@playwright/test';
import { API, bearer } from '../core/messages';
import { withSql } from '../core/schedule';
import { stub, stubInboundAnswerSchema, STUB_URL } from '../core/wa-stub';
import { z } from 'zod';

// Kapso driver (docs/19): switched in DB config, played by tools/wa-stub; no hosted service.

/** = playwright.config.ts E2E_KAPSO; tools/wa-stub's Kapso prefix and its version. */
export const KAPSO_BASE = `${STUB_URL}/kapso`;

const WAIT = { timeout: 30_000, intervals: [500, 1_000, 2_000] };

/** The API's view of each line (POST /messaging/lines/check as the signed-in admin). */
async function lines(admin: Page): Promise<LineCheckView[]> {
  const res = await fetch(`${API}/messaging/lines/check`, { method: 'POST', headers: await bearer(admin) });
  if (!res.ok) throw new Error(`lines check: ${res.status}`);
  return z.array(lineCheckViewSchema).parse(await res.json());
}

/**
 * kapso: WA_PROVIDER=kapso and KAPSO_API_BASE in integration_config; meta: both rows deleted (the
 * env default, meta, applies again). Waits until the API's overlay refresh shows the line under it.
 */
export async function switchNotifications(admin: Page, provider: WaProvider): Promise<void> {
  await withSql(async (sql) => {
    if (provider === 'kapso') {
      await sql`insert into public.integration_config (key, value) values ('WA_PROVIDER', 'kapso'), ('KAPSO_API_BASE', ${KAPSO_BASE})
        on conflict (key) do update set value = excluded.value`;
    } else {
      await sql`delete from public.integration_config where key in ('WA_PROVIDER', 'KAPSO_API_BASE')`;
    }
  });
  await expect
    .poll(async () => (await lines(admin)).find((l) => l.line === 'notifications'), WAIT)
    .toEqual(expect.objectContaining({ provider, configured: true, gaps: [] }));
}

const stubRequestSchema = z.looseObject({
  via: z.enum(['graph', 'kapso', 'crm']),
  method: z.string(),
  path: z.string(),
  auth: z.enum(['api-key', 'bearer', 'oauth', 'none']),
});

/** Every Graph call the stub got since the last reset, with its prefix and credential kind. */
export const stubRequests = () => stub('/__stub/requests', z.array(stubRequestSchema));

/** A guardian writes; «Kapso» forwards Meta's raw payload to /webhooks/kapso, signed (or not). */
export const kapsoInbound = (spec: {
  from: string;
  name?: string;
  text: string;
  signWith?: string;
}) => stub('/__stub/kapso/inbound', stubInboundAnswerSchema, spec);
