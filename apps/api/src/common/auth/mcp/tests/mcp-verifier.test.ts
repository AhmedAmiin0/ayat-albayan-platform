import type { Permission } from '@ab/catalog';
import { mcpRoutes, studentRoutes } from '@ab/shared';
import { ForbiddenException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { checkMcpRead } from '@/common/auth/mcp';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route } from '@/common/http/route';

class McpReadProbe {
  @Route(studentRoutes.list)
  list() {
    return [];
  }

  @Route(studentRoutes.create)
  create() {
    return {};
  }

  @Route(studentRoutes.update)
  update() {
    return {};
  }

  @Route(mcpRoutes.status)
  status() {
    return {};
  }

  plain() {
    return {};
  }
}

const { list, create, update, status, plain } = McpReadProbe.prototype;
const userWith = (role: AuthUser['role'], permissions: Permission[]): AuthUser => ({
  id: 'u1',
  role,
  email: null,
  mcp: true,
  permissions,
});
const admin = userWith('admin', ['mcp.use']);

describe('checkMcpRead: the read-only boundary of an MCP credential', () => {
  it('lets an admin holding mcp.use read an allow-listed GET route', () => {
    expect(() => checkMcpRead(list, admin)).not.toThrow();
  });

  it.each([
    ['a POST route', create],
    ['a PATCH route', update],
    ['a GET route outside the allow-list', status],
    ['a handler without @Route', plain],
  ])('refuses %s', (_name, handler) => {
    expect(() => checkMcpRead(handler, admin)).toThrow(ForbiddenException);
  });

  it.each([
    ['an admin without mcp.use', userWith('admin', [])],
    ['a non-admin holding mcp.use', userWith('sales', ['mcp.use'])],
  ])('refuses %s even on an allow-listed read', (_name, user) => {
    expect(() => checkMcpRead(list, user)).toThrow(ForbiddenException);
  });
});
