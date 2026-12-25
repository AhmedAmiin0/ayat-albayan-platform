import { teacherPreview } from '@/modules/messaging/numbers/crm/inbox/access';

/** Long enough for a question, short enough that one pasted document cannot fill the request. */
export const TURN_MAX = 500;

const NUM = String.raw`\p{Nd}[\p{Nd},.٬٫]*`;
const CUR = String.raw`(?:ريالات|ريال|ر\.س|دولارات|دولار|جنيهات|جنيه|دراهم|درهم|دينار|يورو|sar|usd|eur|egp|aed|\$|€|£)(?!\p{L})`;

/** First match wins in order: a link or an e-mail may hold digits that look like a phone. */
const RULES: readonly (readonly [RegExp, string])[] = [
  [/\b(?:https?:\/\/|www\.)\S+/giu, '[link]'],
  [/[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/gu, '[email]'],
  [/(?<![\p{L}\p{N}])ab-\p{Nd}{1,6}(?!\p{N})/giu, '[code]'],
  [new RegExp(`${CUR}\\s*${NUM}`, 'giu'), '[amount]'],
  [new RegExp(`${NUM}\\s*${CUR}`, 'giu'), '[amount]'],
];

/**
 * A chat text as it may leave the server: links, e-mails, student codes (AB-nnnn) and money
 * amounts become neutral words, and every phone the teachers' mask finds becomes its mark.
 */
export function maskForProvider(text: string): string {
  const words = RULES.reduce((t, [pattern, word]) => t.replace(pattern, word), text);
  return (teacherPreview(words) ?? '').slice(0, TURN_MAX);
}
