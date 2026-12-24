/** The values of one row; null is an empty field of the table. */
export type Row = readonly (string | null)[];

export interface DataTextBuilder {
  /** `name` and `columns` stand as pg_dump prints them, so a name that needs quotes has them. */
  table: (name: string, columns: string, rows: readonly Row[]) => DataTextBuilder;
  /** `called` false: the counter stands before its first number. */
  counter: (name: string, last: number, called?: boolean) => DataTextBuilder;
  /** Text that pg_dump would not write there. */
  raw: (text: string) => DataTextBuilder;
  build: () => string;
}
