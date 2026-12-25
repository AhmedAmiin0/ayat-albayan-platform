import { Injectable } from '@nestjs/common';
import type { DealContact, DealsOfChat } from '@ab/shared';
import type { AuthUser } from '@/common/auth/verify-token';
import { DealAccess } from './deal-access';
import { dealOfChatOf, shownPhone } from './deal.mapper';
import { DealPeople } from './deal-people';
import { DealRepo } from './deal.repo';

/**
 * The contact panel's deals and the deal dialog's contact search. Visibility is SQL's
 * (crm_contacts_visible, whatever crm_contacts_enabled says): the viewer goes with every call.
 */
@Injectable()
export class DealLookupService {
  constructor(
    private readonly deals: DealRepo,
    private readonly people: DealPeople,
    private readonly access: DealAccess,
  ) {}

  async ofChat(conversation: string, user: AuthUser): Promise<DealsOfChat> {
    const viewer = await this.access.viewer(user);
    const found = await this.deals.ofChat(viewer.id, conversation);
    const names = await this.people.names(found);
    return {
      items: found.map((r) => dealOfChatOf(r, names)),
      server_now: new Date().toISOString(),
    };
  }

  async contacts(q: string, user: AuthUser): Promise<{ items: DealContact[] }> {
    const viewer = await this.access.viewer(user);
    const found = await this.deals.contacts(viewer.id, q);
    return {
      items: found.map((r) => ({ id: r.contact_id, name: r.name, phone: shownPhone(r.phone) })),
    };
  }
}
