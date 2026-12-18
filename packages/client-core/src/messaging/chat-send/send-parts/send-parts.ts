import type { TextParts } from './send-parts.types';

/** The seam: the last line break that fits, else the last space, else a hard cut at `max`. */
function seamOf(text: string, max: number): number {
  const fits = text.slice(0, max + 1);
  const seams = [fits.lastIndexOf('\n'), fits.lastIndexOf(' ')];
  return seams.find((at) => at > 0) ?? -1;
}

/**
 * A reply longer than one WhatsApp text (WA_TEXT_MAX) goes as consecutive texts, cut where a
 * reader would: the seam itself is dropped, every other character is kept.
 */
export function splitForSend(text: string, max: number): TextParts {
  if (text.length <= max) return { head: text, rest: '' };
  const seam = seamOf(text, max);
  return seam < 0
    ? { head: text.slice(0, max), rest: text.slice(max) }
    : { head: text.slice(0, seam), rest: text.slice(seam + 1) };
}

/** Every part of a reply in sending order; joined back at their seams they give the text. */
export function splitAllForSend(text: string, max: number): string[] {
  const parts: string[] = [];
  let rest = text;
  while (rest !== '') {
    const next = splitForSend(rest, max);
    parts.push(next.head);
    rest = next.rest;
  }
  return parts;
}
