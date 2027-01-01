/** The lines of a text that comes in pieces. Not node:readline: that one also ends a line at a
 * carriage return or U+2028, which COPY leaves inside a row. */
export async function* linesOf(chunks: AsyncIterable<string>): AsyncGenerator<string> {
  let open = '';
  for await (const chunk of chunks) {
    const [first = '', ...others] = chunk.split('\n');
    const last = others.pop();
    if (last === undefined) open += first;
    else {
      yield open + first;
      yield* others;
      open = last;
    }
  }
  if (open !== '') yield open;
}
