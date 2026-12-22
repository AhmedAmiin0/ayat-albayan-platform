import { searchDigits } from '@ab/core';
import type {
  CrmContactCounts,
  CrmContactListQuery,
  CrmContactPage,
  CrmContactPeople,
} from '@ab/shared';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { CrmContactsAccess, toContactRow } from '@/modules/messaging/numbers/crm/contacts/access';
import { CrmContactsRepo } from '@/modules/messaging/numbers/crm/contacts/store';
import { cursorOf, parseCursor } from './crm-contacts-cursor';
import { pageParts } from './crm-contacts-list.mapper';

const orNull = <T>(value: T | undefined): T | null => value ?? null;
const NO_COUNTS = { all_count: 0, leads: 0, guardians: 0, unowned: 0 };

/**
 * GET /crm/contacts, /counts and /people (docs/77-crm-contacts-plan «Read path»): one keyset
 * page of the people this viewer may see (crm_contacts_page answers limit + 1 rows), owners named
 * in one read. The search box finds names and handles, and digits inside a number.
 */
@Injectable()
export class CrmContactsListService {
  constructor(
    private readonly access: CrmContactsAccess,
    private readonly repo: CrmContactsRepo,
  ) {}

  async list(q: CrmContactListQuery, user: AuthUser): Promise<CrmContactPage> {
    const viewer = this.access.viewer(user);
    const found = await this.repo.page({
      viewer: viewer.id,
      view: q.view,
      search: orNull(q.q),
      digits: searchDigits(q.q ?? ''),
      tag: orNull(q.tag),
      channel: orNull(q.channel),
      stage: orNull(q.stage),
      owner: orNull(q.owner),
      field: orNull(q.field),
      value: orNull(q.value),
      after: q.cursor === undefined ? null : parseCursor(q.cursor),
      limit: q.limit,
    });
    const items = found.slice(0, q.limit);
    const people = await this.repo.names(items.map((r) => r.owner_id));
    const last = items.at(-1);
    const more = last !== undefined && found.length > q.limit;
    return {
      items: items.map((r) => toContactRow(pageParts(r), people)),
      next_cursor: more ? cursorOf({ at: last.last_contact_at, id: last.contact_id }) : null,
      server_now: new Date().toISOString(),
    };
  }

  async counts(user: AuthUser): Promise<CrmContactCounts> {
    const viewer = this.access.viewer(user);
    const row = (await this.repo.counts(viewer.id)) ?? NO_COUNTS;
    return { all: row.all_count, leads: row.leads, guardians: row.guardians, unowned: row.unowned };
  }

  /** The people a contact can be given to, read in the contacts module (works with the inbox off). */
  async people(user: AuthUser): Promise<CrmContactPeople> {
    this.access.viewer(user);
    const found = await this.repo.people();
    return { items: found.map((p) => ({ id: p.id, name: p.full_name })) };
  }
}
