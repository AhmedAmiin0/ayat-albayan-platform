import type { MarketingState } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import type { AuthUser } from '@/common/auth/verify-token';
import { httpError } from '@/common/http/errors';
import { CrmContactsAccess } from '@/modules/messaging/numbers/crm/contacts/access';
import { MARKETING_STOPS, type MarketingStops, type OpenStop } from '@/common/marketing';
import { MarketingPeopleRepo } from './marketing-people.repo';
import type { CrmMarketingWrite } from './marketing-routes.types';

/** Sources where the person stopped by themselves; staff undo them only with a note why. */
const selfSourceSchema = z.enum(['button', 'word', 'family', 'meta', 'import']);
const stoppedByThemselves = (open: readonly OpenStop[]): boolean =>
  open.some((row) => selfSourceSchema.safeParse(row.source).success);

/** A contact's marketing stop over all its phones (contacts.read / contacts.edit). */
@Injectable()
export class CrmMarketingService {
  constructor(
    private readonly access: CrmContactsAccess,
    private readonly people: MarketingPeopleRepo,
    @Inject(MARKETING_STOPS) private readonly optOuts: MarketingStops,
  ) {}

  async read(user: AuthUser, id: string): Promise<MarketingState> {
    return this.optOuts.state(await this.phonesSeen(user, id));
  }

  async write({ user, id, body }: CrmMarketingWrite): Promise<MarketingState> {
    const ids = await this.phonesSeen(user, id);
    const write = {
      ids,
      source: 'staff' as const,
      byId: user.id,
      target: { entity: 'contacts', entityId: id },
    };
    if (!body.allowed) {
      await this.optOuts.stop(write);
      return this.optOuts.state(ids);
    }
    const needsNote = stoppedByThemselves(await this.optOuts.open(ids)) && body.note === undefined;
    if (needsNote) throw httpError(422, 'note_required');
    await this.optOuts.allow({ ...write, ...(body.note === undefined ? {} : { note: body.note }) });
    return this.optOuts.state(ids);
  }

  /** 403 for a teacher (any role but admin and sales), 404 for a contact the caller cannot see. */
  private async phonesSeen(user: AuthUser, id: string): Promise<string[]> {
    await this.access.assertSees(this.access.viewer(user), id);
    return this.people.contactPhones(id);
  }
}
