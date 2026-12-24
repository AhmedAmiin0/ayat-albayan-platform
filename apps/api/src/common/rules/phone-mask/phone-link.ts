import { splitLinks } from '@ab/shared';
import { hasPhone, maskPhones } from './phone-mask';

// A teacher reads the chat's links (docs/72 Part 7 item 6) but never a family's phone, so a link
// is read by the plain-text rule: a phone-length run anywhere in its path, query or fragment,
// once its escapes are decoded (%2B and %20 then cut the number like any separator), makes it a
// phone link. The host is never read: a domain is not a number someone shared. A meeting link's
// own id (zoom.us/j/81234567890) is the one long number spared: masking it breaks the meeting.

const MEETING_IDS: readonly { host: RegExp; id: RegExp }[] = [
  { host: /(?:^|\.)zoom\.us$/iu, id: /^\/(?:j|s|wc\/join)\/[1-9]\d{8,10}(?=\/|$)/u },
];
const ESCAPES = /(?:%[0-9a-f]{2})+/giu;

/** A broken escape sequence stays as it is; its digits are still read. */
const decodedOr = (escapes: string): string => {
  try {
    return decodeURIComponent(escapes);
  } catch {
    return escapes;
  }
};
const decoded = (text: string): string => text.replace(ESCAPES, decodedOr);

const meetingFree = (url: URL): string =>
  MEETING_IDS.filter((m) => m.host.test(url.hostname)).reduce(
    (path, m) => path.replace(m.id, ''),
    url.pathname,
  );

const readPart = (url: URL): string => decoded(`${meetingFree(url)}${url.search}${url.hash}`);

export function linkHoldsPhone(raw: string): boolean {
  const url = URL.parse(raw);
  return hasPhone(url === null ? decoded(raw) : readPart(url));
}

const keptWhole = (href: string | undefined): boolean =>
  href !== undefined && !linkHoldsPhone(href);

/** A link without a phone stays whole (masking would break it); the rest loses its phones. */
export const maskBody = (body: string): string =>
  splitLinks(body)
    .map(({ text, href }) => (keptWhole(href) ? text : maskPhones(decoded(text))))
    .join('');
