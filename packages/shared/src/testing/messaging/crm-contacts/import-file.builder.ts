/** The columns of the file, in order, with their Arabic headers. */
const COLUMNS = [
  ['name', 'الاسم'],
  ['phone', 'رقم الجوال'],
  ['instagram', 'انستغرام'],
  ['messenger', 'فيسبوك'],
  ['tags', 'الوسوم'],
  ['note', 'ملاحظات'],
] as const;

type ImportColumn = (typeof COLUMNS)[number][0];

interface ImportFile {
  rows: Partial<Record<ImportColumn, string>>[];
  delimiter: ',' | ';';
  bom: boolean;
}

interface ImportFileBuilder {
  row: (cells: Partial<Record<ImportColumn, string>>) => ImportFileBuilder;
  semicolons: () => ImportFileBuilder;
  withBom: () => ImportFileBuilder;
  build: () => string;
}

const csvCell = (cell: string, delimiter: string): string =>
  /["\r\n]/.test(cell) || cell.includes(delimiter) ? `"${cell.replace(/"/g, '""')}"` : cell;

function write(file: ImportFile): string {
  const lines = [
    COLUMNS.map(([, header]) => header),
    ...file.rows.map((row) => COLUMNS.map(([key]) => row[key] ?? '')),
  ].map((cells) => cells.map((cell) => csvCell(cell, file.delimiter)).join(file.delimiter));
  return `${file.bom ? '\uFEFF' : ''}${lines.join('\r\n')}\r\n`;
}

const EMPTY: ImportFile = { rows: [], delimiter: ',', bom: false };

/** The text of an uploaded CSV, as Excel writes it: `anImportFile().row({ phone }).build()`. */
export function anImportFile(file: ImportFile = EMPTY): ImportFileBuilder {
  return {
    row: (cells) => anImportFile({ ...file, rows: [...file.rows, cells] }),
    semicolons: () => anImportFile({ ...file, delimiter: ';' }),
    withBom: () => anImportFile({ ...file, bom: true }),
    build: () => write(file),
  };
}
