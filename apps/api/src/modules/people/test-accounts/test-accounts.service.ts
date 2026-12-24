import { testFlagResultSchema, type TestFlagResult } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { TestFlagReader } from '@/common/auth/test-flag';
import { forbidden, notFound } from '@/common/http/errors';
import { isAdmin } from '@/common/auth/roles';
import type { AuthUser } from '@/common/auth/verify-token';
import { z } from 'zod';
import { TestAccountsRepo, type TestFlagWrite } from './test-accounts.repo';
import { testTargetSchema } from './test-accounts.schemas';

/** The 404 code of each target. */
const MISSING = z.record(testTargetSchema, z.string()).readonly().decode({
  student: 'student_not_found',
  profile: 'user_not_found',
});

/**
 * docs/56: the whole family flips, audited in one transaction; grants no visibility. Only the admin
 * base role sets it (403 test_flag_admin_only), whatever grants a custom role holds: a test
 * account skips checks real accounts keep.
 */
@Injectable()
export class TestAccountsService {
  constructor(
    @Inject(TestAccountsRepo) private readonly repo: TestAccountsRepo,
    @Inject(TestFlagReader) private readonly flags: TestFlagReader,
  ) {}

  async set(write: TestFlagWrite, actor: AuthUser): Promise<TestFlagResult> {
    if (!isAdmin(actor)) throw forbidden('test_flag_admin_only');
    const flipped = await this.repo.set(write);
    if (!flipped) throw notFound(MISSING[write.kind]);
    this.flags.forget(flipped.profiles);
    return testFlagResultSchema.parse({ id: flipped.id, is_test: flipped.is_test });
  }
}
