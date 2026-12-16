// Teachers never see a family's phone (docs/72 Part 7 item 6): a family may name a file after a
// number or type one, so names, file names and texts shown to a teacher lose every run of 8 or
// more digits (Latin, Arabic-Indic or Persian, maybe spaced, dashed or after a +).

const DIGIT = '[0-9\\u0660-\\u0669\\u06F0-\\u06F9]';
const RUN = `\\+?${DIGIT}(?:[ .\\-]?${DIGIT}){7,}`;

/** A calendar day is digits and dashes too, and never a phone. */
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const MASK = '•••';

const masked = (run: string): string => (DAY.test(run) ? run : MASK);

export const maskPhones = (text: string): string =>
  text.replace(new RegExp(RUN, 'gu'), masked);

export const hasPhone = (text: string): boolean => maskPhones(text) !== text;
