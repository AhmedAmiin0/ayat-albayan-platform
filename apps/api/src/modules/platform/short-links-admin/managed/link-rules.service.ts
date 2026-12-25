import type { ShortLinkRules } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { loadEnv } from '@/config/env/env';
import { ShortLinksSettings } from '@/modules/platform/short-links';
import { LinkPeopleRepo } from '@/modules/platform/short-links-admin/people';
import { ownerScope } from './managed.access';
import { managedHosts } from './managed.rules';

/** The rules a link is made under, from the same settings LinkTargets applies (docs/19). */
@Injectable()
export class LinkRules {
  constructor(
    @Inject(ShortLinksSettings) private readonly settings: ShortLinksSettings,
    @Inject(LinkPeopleRepo) private readonly people: LinkPeopleRepo,
  ) {}

  async read(user: AuthUser): Promise<ShortLinkRules> {
    const [set, owners] = await Promise.all([this.settings.read(), this.owners(user)]);
    return {
      defaultDays: set.short_link_default_days,
      purgeDays: set.short_link_purge_days,
      hosts: [...managedHosts(loadEnv().WEB_ORIGIN, set.short_link_extra_hosts)],
      ...owners,
    };
  }

  /** Colleagues' names go only to who sees every link anyway. */
  private async owners(user: AuthUser): Promise<Pick<ShortLinkRules, 'owners'>> {
    if (ownerScope(user) !== null) return {};
    const rows = await this.people.owners();
    return { owners: rows.map((p) => ({ id: p.id, name: p.full_name })) };
  }
}
