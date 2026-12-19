import { Test } from '@nestjs/testing';
import { bootWith } from '@/common/auth/auth.fakes';
import type { AuthUser } from '@/common/auth/verify-token';
import { messagingRoot } from './messaging-root';
import type { Feature } from './test-root.types';

/** One request as a test user: the bearer token is the user's key in `users`. */
interface UserCall {
  method: 'GET' | 'POST' | 'DELETE';
  url: string;
  who: string;
  body?: object;
}

interface HttpAppInput {
  feature: Feature;
  /** Provider token → the fake used in its place. */
  fakes: readonly (readonly [unknown, unknown])[];
  users: Readonly<Record<string, AuthUser>>;
}

/** Test helper: a feature over HTTP inside messagingRoot, with fakes swapped in. */
export async function httpApp(input: HttpAppInput) {
  const builder = input.fakes.reduce(
    (b, [token, value]) => b.overrideProvider(token).useValue(value),
    Test.createTestingModule({ imports: [messagingRoot(input.feature)] }),
  );
  const app = await bootWith(builder, input.users);
  const call = (c: UserCall) =>
    app.inject({
      method: c.method,
      url: c.url,
      headers: { authorization: `Bearer ${c.who}` },
      ...(c.body ? { payload: c.body } : {}),
    });
  return { app, call };
}
