import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { done, maybe } from '@/common/db/errors';

@Injectable()
export class McpRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async save(profileId: string, hash: string, expiresAt: string): Promise<void> {
    done(
      await this.db.from('mcp_sessions').upsert({
        profile_id: profileId,
        token_hash: hash,
        expires_at: expiresAt,
      }),
    );
  }

  async expires(profileId: string): Promise<string | null> {
    const row = maybe(
      await this.db
        .from('mcp_sessions')
        .select('expires_at')
        .eq('profile_id', profileId)
        .gt('expires_at', new Date().toISOString())
        .maybeSingle(),
    );
    return row?.expires_at ?? null;
  }

  async owner(hash: string): Promise<string | null> {
    const row = maybe(
      await this.db
        .from('mcp_sessions')
        .select('profile_id, profiles!inner(role, disabled_at)')
        .eq('token_hash', hash)
        .gt('expires_at', new Date().toISOString())
        .eq('profiles.role', 'admin')
        .is('profiles.disabled_at', null)
        .maybeSingle(),
    );
    return row?.profile_id ?? null;
  }

  async revoke(profileId: string): Promise<void> {
    done(await this.db.from('mcp_sessions').delete().eq('profile_id', profileId));
  }
}
