import { z } from 'zod';

// The «الروابط» tab of a chat's saved media (docs/72 Part 7 item 6): the links found in its text
// messages, read from the text each time (nothing is copied or stored).

/** A message with more links than this is a list, not a share: the first ones only. */
export const CHANNEL_LINKS_MAX = 10;

const LINK = /https?:\/\/[^\s<>"'«»]+/giu;

/** Sentence punctuation a writer puts right after a link (Latin and Arabic). */
const TRAILING = /[.,;:!?)\]}،؛؟]+$/u;

const webUrl = z.url({ protocol: /^https?$/i });

const isWebUrl = (raw: string): boolean => webUrl.safeParse(raw).success;

/** The distinct http(s) links of a text, in order, at most CHANNEL_LINKS_MAX. */
export function channelLinksOf(body: string): string[] {
  const found = [...body.matchAll(LINK)].map((m) => m[0].replace(TRAILING, ''));
  return [...new Set(found.filter(isWebUrl))].slice(0, CHANNEL_LINKS_MAX);
}
