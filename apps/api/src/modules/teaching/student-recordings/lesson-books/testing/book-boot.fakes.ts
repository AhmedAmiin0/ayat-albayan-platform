// Boots a books feature with the library's logins (test-only, excluded by *.fakes.ts): bootWith
// plugs in the system roles alone, these logins also hold what the admin granted them.
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import type { TestingModuleBuilder } from '@nestjs/testing';
import { PERMISSION_RESOLVER, TOKEN_VERIFIER } from '@/common/auth/auth.guard';
import type { AuthUser } from '@/common/auth/verify-token';
import { BOOK_USERS, bookResolver, LIMITED_ADMIN, SALES_USER, type BookWho } from './book-users';

export type BookMethod = 'GET' | 'POST' | 'PUT' | 'PATCH';

export async function bootBooks(builder: TestingModuleBuilder) {
  const extra = { sales: SALES_USER, limitedAdmin: LIMITED_ADMIN };
  const users = new Map<string, AuthUser>(Object.entries({ ...BOOK_USERS, ...extra }));
  const verify = async (token: string) => users.get(token) ?? Promise.reject(new Error('token'));
  const mod = await builder
    .overrideProvider(PERMISSION_RESOLVER)
    .useValue(bookResolver)
    .overrideProvider(TOKEN_VERIFIER)
    .useValue(verify)
    .compile();
  const app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  const call = (input: {
    method: BookMethod;
    url: string;
    who?: BookWho | 'sales' | 'limitedAdmin';
    body?: object;
  }) =>
    app.inject({
      method: input.method,
      url: input.url,
      headers: input.who ? { authorization: `Bearer ${input.who}` } : {},
      ...(input.body && { payload: input.body }),
    });
  return { app, call };
}
