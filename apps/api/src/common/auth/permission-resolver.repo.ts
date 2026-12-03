import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { dbPermissionResolver } from './db-permission.resolver';
import type { PermissionCache } from './permission.cache';
import type { PermissionResolver } from './permissions';
import type { TestFlagReader } from './test-flag';

/** Holds the database client the permission resolver reads profiles and roles through. */
@Injectable()
export class PermissionResolverRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  resolver(cache: PermissionCache, flags: TestFlagReader): PermissionResolver {
    return dbPermissionResolver({ db: this.db, cache, flags });
  }
}
