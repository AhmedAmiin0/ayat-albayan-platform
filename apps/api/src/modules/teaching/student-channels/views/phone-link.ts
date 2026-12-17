import { splitLinks } from '@ab/shared';
import { maskPhones, phoneRuns } from './phone-mask';

// A teacher reads the chat's links (docs/72 Part 7 item 6) but never a family's phone. Meeting
// and page links carry long ids (zoom.us/j/81234567890), so a long number alone is no phone:
// a link holds one when a path or query part has a run that starts like a dialled number (a +,
// %2B or a leading 0), or when it is a WhatsApp link, whose only long number is a phone. The
// host is never read: a domain is not a number someone shared.

const WHATSAPP_HOST = /(?:^|\.)(?:wa\.me|whatsapp\.com)$/iu;
const DIALLED = /^\(?(?:\+|0|[\u0660\u06F0])/u;
const PART_EDGE = /[/?&=#;,]/u;

const partsOf = (url: URL): string[] =>
  `${url.pathname}${url.search}`.replaceAll(/%2B/giu, '+').split(PART_EDGE);

export function linkHoldsPhone(raw: string): boolean {
  const url = URL.parse(raw);
  if (url === null) return phoneRuns(raw).length > 0;
  const whatsapp = WHATSAPP_HOST.test(url.hostname);
  const runs = partsOf(url).flatMap(phoneRuns);
  return runs.some((run) => whatsapp || DIALLED.test(run));
}

const keptWhole = (href: string | undefined): boolean =>
  href !== undefined && !linkHoldsPhone(href);

/** A link without a phone stays whole (masking would break it); the rest loses its phones. */
export const maskBody = (body: string): string =>
  splitLinks(body)
    .map(({ text, href }) => (keptWhole(href) ? text : maskPhones(text)))
    .join('');
