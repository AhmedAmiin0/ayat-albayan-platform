import { z } from 'zod';
import { HttpStatusError, httpJson } from '../http-json.mjs';
import { boundedFetch } from '../bounded-fetch.mjs';
import { discover, endpointQuery, publicPaths, routes, searchQuery } from './routes.mjs';
import { accessToken } from './session.mjs';

const origin = 'https://api.ayatalbayan.com';
const identity = z.object({ role: z.string().nullable(), permissions: z.array(z.string()) });
const data = z.union([z.record(z.string(), z.unknown()), z.array(z.unknown())]);
const signIn =
  'Sign in at https://app.ayatalbayan.com/account?tab=security and run tools/scripts/http/ayat-api/login.ps1.';

const shortcuts = [
  ['check_health', '/health', 'Check the live API. Use call_api /ready for dependency checks.'],
  ['whoami', '/auth/me', 'Verify sign-in and show the current role and permissions.'],
  [
    'get_students',
    '/students',
    'Use search for a student name or code. Filter by teacher UUID, status or package.',
  ],
  [
    'get_teachers',
    '/teachers',
    'Find teachers. Use /teachers/{id}/availability for a weekly grid.',
  ],
  ['get_lessons', '/lessons/day', 'Get lessons on a local date, optionally in an IANA time zone.'],
  ['get_payments', '/payments', 'List payments by student, subscription or inclusive local dates.'],
  [
    'get_subscriptions',
    '/subscriptions',
    'Find subscriptions by student, status or partial payment.',
  ],
  ['get_dashboard', '/dashboard/summary', 'Summarize an inclusive range of Riyadh calendar dates.'],
];

function answer(text, isError = false) {
  return { content: [{ type: 'text', text }], isError };
}

class RequestError extends Error {}

function failure(error) {
  if (error instanceof RequestError) return answer(error.message, true);
  if (error instanceof HttpStatusError) {
    const hint = { 401: signIn, 403: 'Your account lacks permission for this read.' };
    return answer('HTTP ' + error.status + '. ' + (hint[error.status] ?? 'Request failed.'), true);
  }
  if (error instanceof z.ZodError) {
    return answer('Invalid input or unexpected API response. Check search_endpoints.', true);
  }
  return answer('API request failed. Check connectivity or request a smaller page.', true);
}

async function authorize(request, credential) {
  if (!/^ab_mcp_[A-Za-z0-9_-]{43}$/.test(credential)) throw new RequestError(signIn);
  const headers = { authorization: 'Bearer ' + credential };
  const me = await httpJson(
    { name: 'Ayat', headers, fetch: request },
    { url: origin + '/auth/me', schema: identity },
  );
  if (me.role !== 'admin' || !me.permissions.includes('mcp.use')) {
    throw new RequestError('An admin account with mcp.use is required.');
  }
  return { me, headers };
}

function requestUrl(path, id, query) {
  const params = path === '/docs-json' ? {} : routes.get(path).parse(query);
  if (path.includes('{id}') !== Boolean(id)) throw new RequestError('Check the route ID.');
  const url = new URL(path.replace('{id}', id), origin);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, String(value));
  return url.href;
}

function reader({ send, token = accessToken }) {
  const request = boundedFetch(send);
  return async ({ path, id, query = {} }) => {
    const url = requestUrl(path, id, query);
    const auth = await authorize(request, await token());
    if (path === '/auth/me') return auth.me;
    const headers = path === '/docs-json' || publicPaths.has(path) ? {} : auth.headers;
    return httpJson({ name: 'Ayat', headers, fetch: request }, { url, schema: data });
  };
}

const invocation = z.object({ name: z.string(), arguments: z.unknown().optional() });

export function createTools(options = {}) {
  const get = reader(options);
  const tools = new Map();
  const add = ({ name, description, schema, run }) => {
    const inputSchema = z.toJSONSchema(schema, { io: 'input' });
    const annotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true };
    tools.set(name, { spec: { name, description, inputSchema, annotations }, schema, run });
  };
  for (const [name, path, description] of shortcuts) {
    add({ name, description, schema: routes.get(path), run: (query) => get({ path, query }) });
  }
  add({
    name: 'search_endpoints',
    description:
      'Search the live OpenAPI catalog by method or path. Only callable GETs are enabled.',
    schema: searchQuery,
    run: async (input) => discover(await get({ path: '/docs-json' }), input),
  });
  add({
    name: 'call_api',
    description: 'Read an approved GET. Use the exact path template, separate id and query fields.',
    schema: endpointQuery,
    run: get,
  });
  const list = [...tools.values()].map((tool) => tool.spec);
  return { list, call: (params) => invoke(tools, params) };
}

async function invoke(tools, params) {
  try {
    const input = invocation.parse(params);
    const tool = tools.get(input.name);
    if (!tool) return answer('Unknown tool.', true);
    const value = await tool.run(tool.schema.parse(input.arguments ?? {}));
    const text = JSON.stringify(value);
    if (text.length > 60_000) return answer('Narrow the filters or reduce pageSize.', true);
    return answer(text);
  } catch (error) {
    return failure(error);
  }
}
