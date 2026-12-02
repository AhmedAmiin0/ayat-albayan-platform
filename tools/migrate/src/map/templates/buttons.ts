// CRM (Meta) template buttons → message_templates.buttons ({ type: 'url', url, text? }, docs/12).
// Quick-reply buttons need an intent (confirm / reschedule / stop) the CRM does not know: such a
// template goes to review instead of guessing.
import { z } from 'zod';

const filled = z.string().trim().min(1);

const urlButtonSchema = z
  .object({
    type: filled.refine((t) => t.toUpperCase() === 'URL'),
    url: filled,
    text: filled.optional().catch(undefined),
  })
  .transform(({ url, text }) => ({ type: 'url' as const, url, ...(text ? { text } : {}) }));

const buttonsSchema = z.array(urlButtonSchema);

type UrlButton = z.infer<typeof buttonsSchema>[number];

/** undefined = a button we cannot represent (quick reply, phone, malformed). null/[] = none. */
export function templateButtons(raw: unknown): UrlButton[] | undefined {
  return buttonsSchema.safeParse(raw ?? []).data;
}
