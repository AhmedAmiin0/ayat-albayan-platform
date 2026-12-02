import type { ThreadView } from '@ab/shared';
import type { Href } from 'expo-router';

/** docs/16: only on a lead still in the funnel, never a family, teacher, converted or lost lead. */
export function registerHref(th: ThreadView | null): Href | null {
  if (!th?.lead_id || !inFunnel(th)) return null;
  return { pathname: '/inbox/book', params: registerParams(th, th.lead_id) };
}

const CLOSED_LEAD: ReadonlySet<ThreadView['lead_status']> = new Set(['converted', 'lost']);

const inFunnel = (th: ThreadView): boolean =>
  !th.guardian_id && !th.teacher_id && !CLOSED_LEAD.has(th.lead_status);

function registerParams(th: ThreadView, leadId: string) {
  const name = th.lead_name ?? th.display_name;
  return {
    leadId,
    phone: th.phone_e164,
    mode: 'register',
    ...(name ? { name } : {}),
    ...(th.lead_source ? { source: th.lead_source } : {}),
  };
}
