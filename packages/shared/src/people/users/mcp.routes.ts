import { defineRoute, instant } from '@ab/core';
import { z } from 'zod';

const access = { path: '/auth/mcp', permissions: ['mcp.use'], tags: ['auth'] } as const;
const status = z.object({ expiresAt: instant.nullable() });
export const mcpTokenSchema = z.string().regex(/^ab_mcp_[A-Za-z0-9_-]{43}$/);
const issued = z.object({ token: mcpTokenSchema, expiresAt: instant });

export const mcpRoutes = {
  status: defineRoute({ ...access, method: 'GET', response: status }),
  issue: defineRoute({ ...access, method: 'POST', response: issued }),
  revoke: defineRoute({ ...access, method: 'DELETE', response: 'empty' }),
};
