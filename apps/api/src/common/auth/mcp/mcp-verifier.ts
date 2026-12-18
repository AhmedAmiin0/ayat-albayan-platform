import { createHash } from 'node:crypto';
import { mcpTokenSchema } from '@ab/shared';
import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import type { TokenVerifier } from '@/common/auth/auth.guard';
import type { AuthUser } from '@/common/auth/verify-token';
import { isAdmin } from '@/common/auth/roles';
import { can } from '@/common/auth/permissions';
import { routeOf } from '@/common/http/route';
import type { McpRepo } from './mcp.repo';

export const tokenHash = (value: string): string =>
  createHash('sha256').update(value).digest('hex');

export function mcpVerifier(verify: TokenVerifier, repo: Pick<McpRepo, 'owner'>): TokenVerifier {
  return async (token) => {
    if (!token.startsWith('ab_mcp_')) return verify(token);
    const id = await repo.owner(tokenHash(mcpTokenSchema.parse(token)));
    if (!id) throw new UnauthorizedException();
    return { id, role: 'admin', email: null, mcp: true };
  };
}

// Only the registered read handlers below can accept an MCP credential, even for a system admin.
const reads = new Set([
  '/auth/me',
  '/students',
  '/students/status-counts',
  '/students/:id',
  '/students/:id/balance',
  '/guardians',
  '/teachers',
  '/teachers/:id',
  '/teachers/:id/availability',
  '/teachers/:id/time-off',
  '/lessons',
  '/lessons/day',
  '/lessons/overview',
  '/payments',
  '/payments/:id',
  '/subscriptions',
  '/subscriptions/:id',
  '/dashboard/summary',
  '/dashboard/work',
]);

export function checkMcpRead(handler: unknown, user: AuthUser): void {
  const route = routeOf(handler);
  if (!isAdmin(user) || !can(user, 'mcp.use')) throw new ForbiddenException();
  if (route?.method !== 'GET' || !reads.has(route.path)) {
    throw new ForbiddenException();
  }
}
