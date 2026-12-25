import type { Page } from '@playwright/test';
import { API, bearer } from '../../core/messages';
import { withSql } from '../../core/schedule';

// The automations routes as the signed-in page's user (docs/77-crm-automations-plan, Routes).

interface Answer {
  status: number;
  body: Record<string, unknown>;
}

export async function automationsApi(
  page: Page,
  req: { method: 'GET' | 'POST' | 'PUT'; path: string; data?: object },
): Promise<Answer> {
  const res = await page.request.fetch(`${API}/crm/automations${req.path}`, {
    method: req.method,
    headers: await bearer(page),
    ...(req.data === undefined ? {} : { data: req.data }),
  });
  const text = await res.text();
  return {
    status: res.status(),
    body: text === '' ? {} : (JSON.parse(text) as Record<string, unknown>),
  };
}

/** Any of the academy's WhatsApp numbers, to send from; null when the run has none. */
export async function anyNumberId(): Promise<string | null> {
  const [row] = await withSql(
    (sql) => sql<{ id: string }[]>`select id from public.wa_numbers
    where channel = 'whatsapp' order by is_default desc, created_at limit 1`,
  );
  return row?.id ?? null;
}

export async function runsOf(automationId: string) {
  return withSql(
    (sql) => sql<{ state: string; end_reason: string | null }[]>`
    select state, end_reason from public.crm_automation_runs
    where automation_id = ${automationId} order by started_at`,
  );
}

export async function automationSends(phone: string) {
  return withSql(
    (sql) => sql<{ id: string }[]>`select id from public.messages
    where phone_e164 = ${phone} and direction = 'outbound' and origin_kind = 'automation'`,
  );
}
