import { z } from 'zod';

const page = {
  page: z.int().min(1).max(10_000).optional(),
  pageSize: z.int().min(1).max(100).optional(),
};
const search = z.string().trim().max(100).optional();
const person = { ...page, search };
const day = z.iso.date();
const windowQuery = {
  from: z.iso.datetime({ offset: true }),
  to: z.iso.datetime({ offset: true }),
  teacherId: z.guid().optional(),
};
const students = {
  ...person,
  status: z
    .enum([
      'new',
      'trial',
      'pending_subscription',
      'active',
      'pending_renewal',
      'expired',
      'paused',
      'churned',
    ])
    .optional(),
  teacher: z.union([z.guid(), z.literal('none')]).optional(),
  package: z.enum(['active', 'none', 'low', 'unpaid']).optional(),
};
const payments = {
  ...page,
  studentId: z.guid().optional(),
  subscriptionId: z.guid().optional(),
  from: day.optional(),
  to: day.optional(),
  method: z.enum(['bank', 'wallet', 'cash', 'other']).optional(),
  kind: z.enum(['payment', 'refund']).optional(),
};
const subscriptions = {
  ...page,
  student: search,
  studentId: z.guid().optional(),
  status: z.enum(['trial', 'active', 'paused', 'expired', 'unpaid', 'cancelled']).optional(),
  paid: z.literal('partial').optional(),
};

export const publicPaths = new Set(['/health', '/ready', '/settings/public', '/public/pricing']);

// Some GETs start a checkout or a connection. Discovery must never grant access on its own.
export const routes = new Map([
  ...[...publicPaths].map((path) => [path, z.strictObject({})]),
  ['/auth/me', z.strictObject({})],
  ['/students', z.strictObject(students)],
  [
    '/students/status-counts',
    z.strictObject({ teacher: students.teacher, package: students.package }),
  ],
  ['/students/{id}', z.strictObject({})],
  ['/students/{id}/balance', z.strictObject({})],
  ['/guardians', z.strictObject(person)],
  ['/teachers', z.strictObject({ ...person, status: z.enum(['active', 'inactive']).optional() })],
  ['/teachers/{id}', z.strictObject({})],
  ['/teachers/{id}/availability', z.strictObject({})],
  ['/teachers/{id}/time-off', z.strictObject({})],
  ['/lessons', z.strictObject(windowQuery)],
  ['/lessons/overview', z.strictObject(windowQuery)],
  ['/lessons/day', z.strictObject({ date: day, tz: z.string().min(1).max(64).optional() })],
  ['/payments', z.strictObject(payments)],
  ['/payments/{id}', z.strictObject({})],
  ['/subscriptions', z.strictObject(subscriptions)],
  ['/subscriptions/{id}', z.strictObject({})],
  ['/dashboard/summary', z.strictObject({ from: day, to: day })],
  ['/dashboard/work', z.strictObject({})],
]);

export const endpointQuery = z.strictObject({
  path: z.enum([...routes.keys()]).describe('Exact approved GET template from search_endpoints.'),
  id: z.guid().optional().describe('Required only for a path with {id}.'),
  query: z.record(z.string(), z.union([z.string(), z.number()])).optional(),
});

export const searchQuery = z.strictObject({
  search: z.string().max(100).default(''),
  page: page.page.default(1),
});

const document = z.object({ paths: z.record(z.string(), z.record(z.string(), z.unknown())) });

export function discover(spec, { search: term, page: number }) {
  const methods = new Set(['get', 'post', 'put', 'patch', 'delete']);
  const entries = Object.entries(document.parse(spec).paths).flatMap(([path, operations]) =>
    Object.keys(operations)
      .filter((method) => methods.has(method))
      .map((method) => ({ path, method: method.toUpperCase() })),
  );
  const matches = entries.filter(({ path, method }) =>
    (method + ' ' + path).toLowerCase().includes(term.toLowerCase()),
  );
  const items = matches.slice((number - 1) * 30, number * 30).map(({ path, method }) => {
    const schema = method === 'GET' && routes.get(path);
    if (!schema) return { method, path, callable: false };
    const { properties, required } = z.toJSONSchema(schema, { io: 'input' });
    return { method, path, callable: true, public: publicPaths.has(path), properties, required };
  });
  return { total: matches.length, page: number, items };
}
