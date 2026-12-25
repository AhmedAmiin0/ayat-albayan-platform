import type { FetchLike } from '@/common/infra/http/db-fetch';

type Row = Record<string, unknown>;

/** The rows by table; the rows a function answers stand under `rpc/<function>`. */
export type Academy = Record<string, Row[]>;

/** One academy: a few rows, the rest of the tables empty. */
export const academy = (): Academy => ({
  settings: [
    { key: 'makeup_window_days', value: 14, is_public: true },
    { key: 'academy_timezone', value: 'Asia/Riyadh', is_public: true },
  ],
  message_templates: [{ key: 'welcome', language: 'ar', body_ar: 'أهلا بكم', buttons: [] }],
  roles: [{ key: 'admin', base_role: 'admin', name_ar: 'مدير', name_en: null }],
});

const HTTP_ANSWER = { academy_timezone: 'Asia/Riyadh', custom: {} };

const listOf = (url: URL, name: string): string[] =>
  (url.searchParams.get(name) ?? '').split(',').filter((part) => part !== '');

const byColumns = (columns: string[]) => (a: Row, b: Row) =>
  columns
    .map((column) => String(a[column]).localeCompare(String(b[column])))
    .find((order) => order !== 0) ?? 0;

/** Like the database: without an order the rows come as they please, another way on each page. */
function inOrder(rows: Row[], url: URL): Row[] {
  const columns = listOf(url, 'order').map((part) => part.replace(/\.asc$/, ''));
  if (columns.length > 0) return rows.toSorted(byColumns(columns));
  return url.searchParams.get('offset') === '0' ? rows : rows.toReversed();
}

/** Only the columns that were asked for; a column the row does not name is empty. */
const cut = (row: Row, columns: string[]): Row =>
  Object.fromEntries(columns.map((column) => [column, row[column] ?? null]));

const pageOf = (rows: Row[], url: URL): Row[] => {
  const from = Number(url.searchParams.get('offset') ?? 0);
  const to = from + Number(url.searchParams.get('limit') ?? rows.length);
  const columns = listOf(url, 'select');
  return inOrder(rows, url)
    .slice(from, to)
    .map((row) => cut(row, columns));
};

const PROGRAM = 'http://127.0.0.1:3000/settings/public';

/** The database and the running program, both behind one fetch; no other address answers. */
export const serverOf =
  (tables: Academy, answer: object = HTTP_ANSWER): FetchLike =>
  (input) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    if (url.href === PROGRAM) return Promise.resolve(Response.json(answer));
    const place = /^\/rest\/v1\/((?:rpc\/)?\w+)$/.exec(url.pathname)?.[1];
    if (place === undefined) return Promise.resolve(new Response(null, { status: 404 }));
    return Promise.resolve(Response.json(pageOf(tables[place] ?? [], url)));
  };
