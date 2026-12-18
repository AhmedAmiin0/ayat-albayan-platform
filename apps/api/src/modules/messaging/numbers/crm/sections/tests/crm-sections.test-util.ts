import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import type { TokenVerifier } from '@/common/auth/auth.guard';
import type { AuthUser } from '@/common/auth/verify-token';

const USERS: Record<string, AuthUser> = {
  admin: { id: 'a0000000-0000-4000-8000-000000000001', email: null, role: 'admin' },
  teacher: { id: 'p0000000-0000-4000-8000-000000000002', email: null, role: 'teacher' },
  sales: { id: 's0000000-0000-4000-8000-000000000003', email: null, role: 'sales' },
};

export const verifyAs: TokenVerifier = (token) => {
  const user = USERS[token];
  return user ? Promise.resolve(user) : Promise.reject(new Error('bad token'));
};

export interface CrmApp {
  app: NestFastifyApplication;
}
