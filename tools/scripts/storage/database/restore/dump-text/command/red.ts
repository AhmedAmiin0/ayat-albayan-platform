/** A stop whose sentence may stand in the public log: it never quotes what was read. */
export class Red extends Error {
  override readonly name = 'Red';
}
