import { teacherPreview } from '@/modules/messaging/numbers/crm/inbox/access';

/** Long enough for a question, short enough that one pasted document cannot fill the request. */
const TURN_MAX = 500;

const NUM = String.raw`\p{Nd}[\p{Nd},.٬٫]*`;
const CUR = String.raw`(?:ريالات|ريال|ر\.س|دولارات|دولار|جنيهات|جنيه|جنية|دراهم|درهم|دينار|يورو|sar|sr|usd|eur|egp|aed|\$|€|£)(?!\p{L})`;
const TLD = 'com|net|org|me|ly|io|co|sa|eg|ae|app|link|info|gg|to|tv';
/** Anything a person puts between the digits of a phone: spaces, dashes, dots, slashes, marks. */
const GLUE = String.raw`[\s\-\u2010-\u2015._/()٫٬\u200e\u200f\u202a-\u202e\u2066-\u2069]*`;

/** In order: a link or an e-mail may hold digits that look like a phone or an amount. */
const RULES: readonly (readonly [RegExp, string])[] = [
  [/\b(?:https?:\/\/|www\.)\S+/giu, '[link]'],
  [/[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/gu, '[email]'],
  [
    new RegExp(
      String.raw`(?<![\p{L}\p{N}.])(?:[\p{L}\p{N}-]+\.)+(?:${TLD})(?:\/\S*)?(?!\p{L})`,
      'giu',
    ),
    '[link]',
  ],
  [/(?<![\p{L}\p{N}])ab[\s\-\u2010-\u2015_]?\p{Nd}{1,6}(?!\p{N})/giu, '[code]'],
  [new RegExp(`${CUR}\\s*${NUM}`, 'giu'), '[amount]'],
  [new RegExp(`${NUM}\\s*${CUR}`, 'giu'), '[amount]'],
  [/(?<!\p{Nd})\p{Nd}{1,3}(?:[,٬]\p{Nd}{3})+(?!\p{Nd})/gu, '[amount]'],
  [new RegExp(String.raw`\+?\p{Nd}(?:${GLUE}\p{Nd}){6,}`, 'gu'), '•••'],
];

/**
 * A chat text as it may leave the server: links, e-mails, student codes and money amounts become
 * neutral words, and every phone becomes the teachers' mark (their mask runs last as well).
 */
export function maskForProvider(text: string): string {
  const words = RULES.reduce((t, [pattern, word]) => t.replace(pattern, word), text);
  return (teacherPreview(words) ?? '').slice(0, TURN_MAX);
}
