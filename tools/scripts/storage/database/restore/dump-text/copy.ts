import { Red } from './command/index.ts';
import type { CopyReader, CopyTable } from './copy.types.ts';

const NAME = String.raw`(?:"(?:[^"]|"")*"|[^\s"().,;]+)`;
// A table without columns has two spaces in the place of the list.
const OPENS = new RegExp(String.raw`^COPY (${NAME}\.${NAME}) (?:\((.*)\))? FROM stdin;$`);
const ENDS = String.raw`\.`;

function opened(line: string): CopyTable | null {
  const [, name, columns = ''] = OPENS.exec(line) ?? [];
  return name === undefined ? null : { name, columns };
}

/** Reads the text of a data-only dump line by line and tells `reader` what stands in it. */
export async function readCopy(lines: AsyncIterable<string>, reader: CopyReader): Promise<void> {
  let table: CopyTable | null = null;
  const outside = (line: string): CopyTable | null => {
    const next = opened(line);
    if (next === null) reader.outside(line);
    else reader.table(next);
    return next;
  };
  for await (const line of lines) {
    if (table === null) table = outside(line);
    else if (line === ENDS) table = null;
    else reader.row(table, line);
  }
  if (table !== null) throw new Red('the text ends in the middle of a table');
}
