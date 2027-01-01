import { splitLinks, type TextPart } from '@ab/shared';
import { withoutIds, withoutSiteIds } from './link-ids';
import { hasPhone, maskPhones, PHONE_MASK, phonesIn } from './phone-mask';
import { digitCount } from './plain-text';

// A teacher reads the chat's links (docs/72 Part 7 item 6) but never a family's phone, so a link
// is read by the plain-text rule: a phone-length run anywhere in it, once its escapes are decoded
// (%2B and %20 then cut the number like any separator), makes it a phone link. A link is lost once
// it is masked, so ids and days are taken out first (link-ids.ts) and the count starts one digit
// later than in a text: an order number of seven digits keeps its link.

const LINK_DIGITS = 8;
/** An escape escaped again: %252B is %2B is a plus. */
const NESTED = /%(?:25)+(?=[0-9a-f]{2})/giu;
const ESCAPES = /(?:%[0-9a-f]{2})+/giu;

/** A broken escape sequence stays as it is; its digits are still read. */
const decodedOr = (escapes: string): string => {
  try {
    return decodeURIComponent(escapes);
  } catch {
    return escapes;
  }
};
const decoded = (text: string): string => text.replace(NESTED, '%').replace(ESCAPES, decodedOr);

export const linkHoldsPhone = (link: string): boolean =>
  phonesIn(withoutIds(decoded(withoutSiteIds(link)))).some((run) => digitCount(run) >= LINK_DIGITS);

/** Words that only read as a number once decoded are shown decoded; «100%50» stays as typed. */
const maskText = (text: string): string => {
  const own = maskPhones(text);
  return hasPhone(decoded(own)) ? maskPhones(decoded(text)) : own;
};

const maskPart = (text: string, href: string | undefined): string => {
  if (href === undefined) return maskText(text);
  return linkHoldsPhone(href) ? maskPhones(decoded(text)) : text;
};

/** Where a chat link takes a phone, when nothing but digits and signs stands there to its end. */
const CHAT = [
  String.raw`(?:https?://)?(?:www\.)?wa\.me/`,
  String.raw`https?://(?:api|web)\.whatsapp\.com/send/?\?(?:[^#]*&)?phone=`,
  String.raw`https?://t\.me/(?=\+)`,
];
const CHAT_LINK = new RegExp(String.raw`^(?:${CHAT.join('|')})(?=[^\p{L}&#]*$)`, 'iu');
/** With so many digits a phone is whole, and what follows is no part of it. */
const WHOLE_PHONE = 11;

/** A blank ends a link, so the phone it began may go on in the text: both are read as one then. */
const splitPhone = (part: string, behind: string): string | undefined => {
  const link = decoded(part);
  const site = CHAT_LINK.exec(link)?.[0];
  if (site === undefined) return undefined;
  const start = link.slice(site.length);
  const read = maskText(start + behind);
  const goesOn = digitCount(start) < WHOLE_PHONE && read !== maskText(start) + maskText(behind);
  return goesOn ? site + read : undefined;
};

/** A link without a phone stays whole (masking would break it); the rest loses its phones. */
export const maskBody = (body: string): string => {
  const parts = splitLinks(body);
  const joined = parts.map(({ text }, i) => splitPhone(text, parts[i + 1]?.text ?? ''));
  const readPart = ({ text, href }: TextPart, i: number): string =>
    joined[i] ?? (joined[i - 1] === undefined ? maskPart(text, href) : '');
  return parts.map(readPart).join('');
};

/** An edit made from the masked text would store the mask in place of the number it stands for. */
export const losesPhone = (stored: string, typed: string): boolean =>
  typed.includes(PHONE_MASK) && maskBody(stored) !== stored;
