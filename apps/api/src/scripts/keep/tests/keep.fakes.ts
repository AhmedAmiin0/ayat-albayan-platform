import type { FetchLike } from '@/common/infra/http/db-fetch';

type Row = Record<string, unknown>;

export type Academy = Record<string, Row[]>;

/** One academy: a few rows, the rest of the tables empty. */
export const academy = (): Academy => ({
  settings: [
    { key: 'academy_timezone', value: 'Asia/Riyadh', is_public: true },
    { key: 'makeup_window_days', value: 14, is_public: true },
  ],
  message_templates: [{ key: 'welcome', language: 'ar', body_ar: 'أهلا بكم', buttons: [] }],
  roles: [{ key: 'admin', base_role: 'admin', name_ar: 'مدير', name_en: null }],
});

const HTTP_ANSWER = { academy_timezone: 'Asia/Riyadh', custom: {} };

const pageOf = (rows: Row[], url: URL): Row[] => {
  const from = Number(url.searchParams.get('offset') ?? 0);
  return rows.slice(from, from + Number(url.searchParams.get('limit') ?? rows.length));
};

const PROGRAM = 'http://127.0.0.1:3000/settings/public';

/** The database and the running program, both behind one fetch; no other address answers. */
export const serverOf =
  (tables: Academy, answer: object = HTTP_ANSWER): FetchLike =>
  (input) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    if (url.href === PROGRAM) return Promise.resolve(Response.json(answer));
    const table = /^\/rest\/v1\/(\w+)$/.exec(url.pathname)?.[1];
    if (table === undefined) return Promise.resolve(new Response(null, { status: 404 }));
    return Promise.resolve(Response.json(pageOf(tables[table] ?? [], url)));
  };
