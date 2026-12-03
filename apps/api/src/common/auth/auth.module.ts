import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { loadEnv } from '@/config/env/env';
import { SharedCache } from '@/common/infra/cache/shared-cache';
import { AuthController } from './auth.controller';
import { AuthGuard, TOKEN_VERIFIER } from './auth.guard';
import { dbPermissionResolver } from './db-permission.resolver';
import { MeZoneRepo } from './me-zone.repo';
import { PermissionCache } from './permission.cache';
import { PermissionResolverRepo } from './permission-resolver.repo';
import { PERMISSION_RESOLVER } from './permissions';
import { TestFlagRepo, TestFlagReader } from './test-flag';
import { createTokenVerifier } from './verify-token';

/**
 * Global so the roles module can clear the permission cache after a change, PushAudience can check
 * a recipient's permissions, and the test-account switches can drop a cached flag.
 */
@Global()
@Module({
  controllers: [AuthController],
  providers: [
    {
      provide: TOKEN_VERIFIER,
      useFactory: () => {
        const env = loadEnv();
        const jwtSecret = env.SUPABASE_JWT_SECRET;
        return createTokenVerifier({ supabaseUrl: env.SUPABASE_URL, jwtSecret });
      },
    },
    {
      provide: PermissionCache,
      inject: [{ token: SharedCache, optional: true }],
      useFactory: (shared?: SharedCache) => new PermissionCache(Date.now, shared),
    },
    {
      provide: PERMISSION_RESOLVER,
      inject: [PermissionResolverRepo, PermissionCache, TestFlagReader],
      useFactory: (repo: PermissionResolverRepo, cache: PermissionCache, flags: TestFlagReader) =>
        dbPermissionResolver({ rows: repo, cache, flags }),
    },
    PermissionResolverRepo,
    TestFlagRepo,
    {
      provide: TestFlagReader,
      inject: [TestFlagRepo],
      useFactory: (repo: TestFlagRepo) => new TestFlagReader(repo),
    },
    { provide: APP_GUARD, useClass: AuthGuard },
    MeZoneRepo,
  ],
  exports: [PermissionCache, PERMISSION_RESOLVER, MeZoneRepo, TestFlagReader],
})
export class AuthModule {}
