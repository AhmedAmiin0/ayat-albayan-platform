import { testRule } from '../../rule-testers.js';
import { queryKeyFactoryRule } from '../index.js';

const literal = { messageId: 'literal' };

testRule(
  { name: 'query-key-factory', rule: queryKeyFactoryRule, lang: 'ts' },
  {
    valid: [
      "useQuery({ queryKey: pathKey('/students'), queryFn });",
      "useQuery({ queryKey: listKey('/leads', { status }), queryFn });",
      "useQuery({ queryKey: [...pathKey('/lessons'), 'list', params], queryFn });",
      "useQuery({ queryKey: [...listKey('/leads'), extra], queryFn });",
      'useQuery({ queryKey: threadKeys.chat(phone), queryFn });',
      'client.invalidateQueries({ queryKey: threadKeys.all });',
      "useQuery({ queryKey: [...threadKeys.all, 'x'], queryFn });",
      'useQuery({ queryKey: leadRoutes.one.key.of({ id }), queryFn });',
      'client.invalidateQueries({ queryKey: leadRoutes.list.key.all });',
      'useQuery({ queryKey: [...leadRoutes.one.key.of({ id }), page], queryFn });',
      'const q = routeQuery(leadRoutes.one, { id }); client.invalidateQueries({ queryKey: q.queryKey });',
      'client.invalidateQueries({ queryKey: routeQuery(route, input).queryKey });',
      "const threads = pathKey('/threads'); useQuery({ queryKey: [...threads, id], queryFn });",
      'const key = threadKeys.chat(phone); useQuery({ queryKey: key, queryFn });',
      // A key handed in by the caller is checked where the caller builds it.
      'function use(queryKey) { return client.invalidateQueries({ queryKey }); }',
      "function use(queryKey) { return client.invalidateQueries({ queryKey: [...queryKey, 'list'] }); }",
      "import { threadKeys } from '@ab/client-core'; useQuery({ queryKey: threadKeys.all, queryFn });",
      // A key built elsewhere (an import, a helper) is checked where it is built.
      "import { USERS_KEY } from './keys'; useQuery({ queryKey: USERS_KEY, queryFn });",
      'useQuery({ queryKey: makeKey(id), queryFn });',
      "const KEY = pathKey('/x'); useQuery({ queryKey: KEY, queryFn });",
      // Other objects may carry a list called queryKey only as data, not as a key property.
      "const rows = [{ name: 'queryKey' }];",
    ],
    invalid: [
      { code: "useQuery({ queryKey: ['students'], queryFn });", errors: [literal] },
      { code: "client.invalidateQueries({ queryKey: ['lessons'] });", errors: [literal] },
      { code: "client.invalidateQueries({ 'queryKey': ['lessons'] });", errors: [literal] },
      { code: 'useQuery({ queryKey: [], queryFn });', errors: [literal] },
      {
        code: 'keys.map((key) => client.invalidateQueries({ queryKey: [key] }));',
        errors: [literal],
      },
      {
        code: "const KEY = ['assistants']; useQuery({ queryKey: [...KEY, 'x'], queryFn });",
        errors: [literal],
      },
      {
        code: "const KEY = ['assistants']; useQuery({ queryKey: KEY, queryFn });",
        errors: [literal],
      },
      {
        code: "import { USERS_KEY } from './keys'; useQuery({ queryKey: [...USERS_KEY, 1], queryFn });",
        errors: [literal],
      },
      { code: "useQuery({ queryKey: [...makeKey(id), 'x'], queryFn });", errors: [literal] },
    ],
  },
);

testRule(
  { name: 'query-key-factory', rule: queryKeyFactoryRule, lang: 'ts' },
  {
    valid: [
      {
        code: "export const lessonKeys = { all: ['lessons'], one: (id) => ['lessons', id] };",
        filename: 'src/lesson.keys.ts',
      },
      { code: "useQuery({ queryKey: ['lessons'], queryFn });", filename: 'src/lesson.keys.ts' },
    ],
    invalid: [
      {
        code: "useQuery({ queryKey: ['lessons'], queryFn });",
        filename: 'src/lesson.keys.types.ts',
        errors: [literal],
      },
    ],
  },
);
