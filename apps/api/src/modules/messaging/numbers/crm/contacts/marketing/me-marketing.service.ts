import type { MarketingState, MeMarketingSet } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { forbidden, notFound } from '@/common/http/errors';
import { MARKETING_STOPS, type MarketingStops, type OptOutWrite } from '@/common/rules/marketing';
import { MarketingPeopleRepo } from './marketing-people.repo';

/** The signed-in guardian's own marketing stop; never a student's own login. */
@Injectable()
export class MeMarketingService {
  constructor(
    private readonly people: MarketingPeopleRepo,
    @Inject(MARKETING_STOPS) private readonly optOuts: MarketingStops,
  ) {}

  async read(user: AuthUser): Promise<MarketingState> {
    return this.optOuts.state((await this.own(user)).ids);
  }

  async write(user: AuthUser, body: MeMarketingSet): Promise<MarketingState> {
    const write = await this.own(user);
    await (body.allowed ? this.optOuts.allow(write) : this.optOuts.stop(write));
    return this.optOuts.state(write.ids);
  }

  private async own(user: AuthUser): Promise<OptOutWrite> {
    if (user.role !== 'guardian') throw forbidden('guardian_only');
    const guardian = await this.people.guardianOf(user.id);
    if (guardian === null) throw notFound('guardian_not_found');
    const target = { entity: 'guardians', entityId: guardian.id };
    return { ids: guardian.phones, source: 'family', byId: user.id, target };
  }
}
