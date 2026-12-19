import { authMeRoutes, authMeSchema, type AuthMe } from '@ab/shared';
import { Controller, Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ApiBearerAuth } from '@nestjs/swagger';
import { loadEnv } from '@/config/env/env';
import { Route } from '@/common/http/route';
import { asResponse } from '@/common/http/returns';
import { SharedCache } from '@/common/infra/cache/shared-cache';
import { DB, type Db } from '@/common/db/db.module';
import { AuthGuard, TOKEN_VERIFIER } from './auth.guard';
import { dbPermissionResolver } from './db-permission.resolver';
import { CurrentUser, SignedIn } from './decorators';
import { McpController, McpRepo, mcpVerifier } from './mcp';
import { MeZoneRepo } from './me-zone.repo';
import { PermissionCache } from './permission.cache';
import { PERMISSION_RESOLVER } from './permissions';
import { TestFlagRepo, TestFlagReader } from './test-flag';
import { createTokenVerifier, type AuthUser } from './verify-token';

@ApiBearerAuth()
@Controller()
export class AuthController {
  constructor(private readonly zones: MeZoneRepo) {}

  /** tz null means the device's zone, locale null keeps the app's language (docs/34 §2). */
  @Route(authMeRoutes.me)
  @SignedIn()
  async me(@CurrentUser() user: AuthUser): Promise<AuthMe> {
    const { isTest = false, ...me } = user;
    const reads = [this.zones.zoneOf(user.id), this.zones.localeOf(user.id)] as const;
    const [tz, locale] = await Promise.all(reads);
    const permissions = [...(user.permissions ?? [])];
    return asResponse(authMeSchema, { ...me, permissions, tz, locale, is_test: isTest });
  }
}

/**
 * Global so the roles module can clear the permission cache after a change, PushAudience can check
 * a recipient's permissions, and the test-account switches can drop a cached flag.
 */
@Global()
@Module({
  controllers: [AuthController, McpController],
  providers: [
    {
      provide: TOKEN_VERIFIER,
      inject: [McpRepo],
      useFactory: (repo: McpRepo) => {
        const env = loadEnv();
        const jwtSecret = env.SUPABASE_JWT_SECRET;
        return mcpVerifier(createTokenVerifier({ supabaseUrl: env.SUPABASE_URL, jwtSecret }), repo);
      },
    },
    {
      provide: PermissionCache,
      inject: [{ token: SharedCache, optional: true }],
      useFactory: (shared?: SharedCache) => new PermissionCache(Date.now, shared),
    },
    {
      provide: PERMISSION_RESOLVER,
      inject: [DB, PermissionCache, TestFlagReader],
      useFactory: (db: Db, cache: PermissionCache, flags: TestFlagReader) =>
        dbPermissionResolver({ db, cache, flags }),
    },
    TestFlagRepo,
    {
      provide: TestFlagReader,
      inject: [TestFlagRepo],
      useFactory: (repo: TestFlagRepo) => new TestFlagReader(repo),
    },
    { provide: APP_GUARD, useClass: AuthGuard },
    MeZoneRepo,
    McpRepo,
  ],
  exports: [PermissionCache, PERMISSION_RESOLVER, MeZoneRepo, TestFlagReader],
})
export class AuthModule {}
