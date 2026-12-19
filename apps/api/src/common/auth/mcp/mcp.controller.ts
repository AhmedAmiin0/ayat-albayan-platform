import { randomBytes } from 'node:crypto';
import { mcpRoutes } from '@ab/shared';
import { Controller, ForbiddenException, Header, HttpCode } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import { isAdmin } from '@/common/auth/roles';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route } from '@/common/http/route';
import { tokenHash } from './mcp-verifier';
import { McpRepo } from './mcp.repo';

function adminId(user: AuthUser): string {
  if (!isAdmin(user) || user.mcp) throw new ForbiddenException();
  return user.id;
}

@ApiBearerAuth()
@Controller()
export class McpController {
  constructor(private readonly repo: McpRepo) {}

  @Route(mcpRoutes.status)
  @Header('Cache-Control', 'no-store')
  async status(@CurrentUser() user: AuthUser) {
    return { expiresAt: await this.repo.expires(adminId(user)) };
  }

  @Route(mcpRoutes.issue)
  @Header('Cache-Control', 'no-store')
  async issue(@CurrentUser() user: AuthUser) {
    const id = adminId(user);
    const token = 'ab_mcp_' + randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    await this.repo.save(id, tokenHash(token), expiresAt);
    return { token, expiresAt };
  }

  @Route(mcpRoutes.revoke)
  @HttpCode(204)
  async revoke(@CurrentUser() user: AuthUser): Promise<void> {
    await this.repo.revoke(adminId(user));
  }
}
