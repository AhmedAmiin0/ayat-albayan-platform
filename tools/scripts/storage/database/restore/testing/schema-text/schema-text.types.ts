export interface ObjectText {
  readonly name: string;
  readonly type: string;
  readonly schema: string;
  readonly owner: string;
  readonly sql: string;
  /** What `ALTER … OWNER TO` calls it; empty for an object that has no owner of its own. */
  readonly owned: string;
}
