/** The line that opens a table's rows: its name and its columns, as pg_dump writes them. */
export interface CopyTable {
  readonly name: string;
  readonly columns: string;
}

/** Who reads a text of rows: is told each table, each row, and each line that stands outside. */
export interface CopyReader {
  table: (table: CopyTable) => void;
  row: (table: CopyTable, line: string) => void;
  outside: (line: string) => void;
}
