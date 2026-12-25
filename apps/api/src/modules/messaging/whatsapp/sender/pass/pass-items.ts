import {
  overlayNumbers,
  type OverlayNumber,
} from '@/common/configuration/integrations/numbers-overlay';
import { routeOf } from '@/modules/messaging/whatsapp/numbers/number-route';
import type { NumberRoutes } from '@/modules/messaging/whatsapp/numbers/number-routes';
import { lineOf } from '@/modules/messaging/whatsapp/sender/send-line';
import type { DueMessage, SenderRepo } from '@/modules/messaging/whatsapp/sender/sender.repo';
import type { PassItem } from '@/modules/messaging/whatsapp/sender/drain';

/** A pass's rows ready to drain, and the numbers they route over (null: legacy). */
export interface PassRead {
  items: PassItem[];
  numbers: readonly OverlayNumber[] | null;
}

interface PassSources {
  queries: SenderRepo;
  /** Absent = module mode sends nothing. */
  routes?: NumberRoutes | undefined;
}

/** `rows(keys)` reads the due rows of the templates a send may use now. */
interface PassInput {
  now: Date;
  rows: (keys: string[]) => Promise<DueMessage[]>;
}

/** Legacy (comms_source = legacy): each row's lock key is its line. */
async function linesRead(sources: PassSources, input: PassInput): Promise<PassRead> {
  const { queries } = sources;
  const templates = new Map((await queries.approvedTemplates()).map((t) => [t.key, t]));
  const due = await input.rows([...templates.keys()]);
  const items = due.map((row) => {
    const template = templates.get(row.template_key ?? '') ?? null;
    const job = { row, template, now: input.now };
    return { job, pause: lineOf(row, template, queries.chatConfigured) };
  });
  return { items, numbers: null };
}

/**
 * Module mode (docs/23c): each row's number from routeOf (none = the worker leaves it queued). A
 * broken token pauses that NUMBER for the rest of the pass; the role's other numbers keep sending.
 */
async function numbersRead(
  routes: NumberRoutes,
  input: PassInput & { numbers: readonly OverlayNumber[] },
): Promise<PassRead> {
  const { pass, templates: rows } = await routes.pass(input.numbers);
  const templates = new Map(rows.map((t) => [t.key, t]));
  const due = await input.rows([...templates.keys()]);
  const items = due.map((row) => {
    const template = templates.get(row.template_key ?? '') ?? null;
    const route = routeOf(pass, { row, template });
    return { job: { row, template, now: input.now, route }, pause: route?.numberId ?? null };
  });
  return { items, numbers: input.numbers };
}

/** The rows of one pass with their template, route and lock key; null when nothing may send. */
export function passRead(sources: PassSources, input: PassInput): Promise<PassRead | null> {
  const numbers = overlayNumbers();
  if (numbers === null) return linesRead(sources, input);
  return sources.routes
    ? numbersRead(sources.routes, { ...input, numbers })
    : Promise.resolve(null);
}
