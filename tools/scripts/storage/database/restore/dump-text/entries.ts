import { Red } from './command/index.ts';
import type { DumpEntry, EntryHead, Frame } from './entries.types.ts';

// The dump sets standard_conforming_strings: a backslash is a letter like any other, and a quote
// that is written twice reads as the end of one string and the start of the next.
const OPENS = /--|'|"|\$\w*\$/g;

const EDGE = 'PostgreSQL database dump(?: complete)?';
const HEADER = [
  'Name: ([^\\n]*)',
  'Type: ([A-Z][A-Z ]*)',
  'Schema: ([^\\n]*)',
  'Owner: ([^\\n]*?)(?:; Tablespace: [^\\n]*)?',
].join('; ');
const FRAME = new RegExp(`(?<![^\\n])--\\n-- (?:${EDGE}|${HEADER})\\n--\\n`, 'y');

function find(text: string, sign: RegExp, at: number): RegExpExecArray | null {
  sign.lastIndex = at;
  return sign.exec(text);
}

function frameAt(text: string, at: number): Frame | null {
  const found = find(text, FRAME, at);
  if (found === null) return null;
  const [whole, name, type = '', schema = '', owner = ''] = found;
  const head: EntryHead | null = name === undefined ? null : { name, type, schema, owner };
  return { at, end: at + whole.length, head };
}

function closeOf(text: string, { 0: sign, index }: RegExpExecArray): number {
  const close = sign === '--' ? '\n' : sign;
  const at = text.indexOf(close, index + sign.length);
  if (at === -1) throw new Red('the text ends in the middle of an object');
  return at + close.length;
}

/** The frames outside of quotes: a function's text may hold lines that look like one. */
function framesOf(text: string): Frame[] {
  const frames: Frame[] = [];
  let open = find(text, OPENS, 0);
  while (open !== null) {
    const frame = open[0] === '--' ? frameAt(text, open.index) : null;
    if (frame !== null) frames.push(frame);
    open = find(text, OPENS, frame?.end ?? closeOf(text, open));
  }
  return frames;
}

// pg_dump writes these for the next object, above its header.
const SETTINGS = /(?<=\n)(?:SET default_(?:tablespace|table_access_method) = [^\n]*;\n+)+$/;

// A right that another role gave stands between two lines that name that role.
const RIGHT = /SET SESSION AUTHORIZATION [^\n]*\n[\s\S]*?\nRESET SESSION AUTHORIZATION;|[^\n]+/g;
const RIGHTS = new Set(['ACL', 'DEFAULT ACL']);

/** Rights stand in the order in which they were given, and that order means nothing. */
function bodyOf(type: string, text: string): string {
  const body = text.replace(SETTINGS, '').replace(/^\n+/, '').replace(/\n+$/, '');
  return RIGHTS.has(type) ? (body.match(RIGHT) ?? []).sort().join('\n') : body;
}

/** The objects of the text of a schema-only dump, in the order of the text. */
export function readEntries(text: string): DumpEntry[] {
  const frames = framesOf(text);
  if (frames.at(-1)?.head) throw new Red('the text ends in the middle of an object');
  return frames.flatMap(({ end, head }, n) =>
    head === null ? [] : [{ ...head, body: bodyOf(head.type, text.slice(end, frames[n + 1]?.at)) }],
  );
}
