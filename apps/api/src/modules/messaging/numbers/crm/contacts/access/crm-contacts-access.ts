import { permissionSchema, type Permission } from '@ab/catalog';
import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { can } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/verify-token';
import { forbidden, notFound } from '@/common/http/errors';
import {
  CrmContactsRepo,
  type CrmVisibleRow,
} from '@/modules/messaging/numbers/crm/contacts/store';
import type { CrmContactsViewer, CrmSeenSplit } from './access.types';

const contactsRoleSchema = z.enum(['admin', 'sales']);

/** The keys a role needs to read a contact back (crm_contacts_visible); an admin-based role too. */
const READ_KEYS = z
  .record(contactsRoleSchema, z.array(permissionSchema).readonly())
  .readonly()
  .decode({ admin: ['contacts.read'], sales: ['contacts.read', 'inbox.read'] });

/**
 * Who may ask what of the contacts (docs/77-crm-contacts-plan «Who sees whom»). The route holds
 * contacts.read (or the write's key); crm_contacts_visible derives the keys again from
 * role_permissions, so the API cannot widen them. The teacher role is refused whatever its keys
 * say. A contact the caller cannot see is 404 contact_not_found, never 403. Nothing here asks the
 * inbox switch: contacts work with the inbox off.
 */
@Injectable()
export class CrmContactsAccess {
  constructor(private readonly repo: CrmContactsRepo) {}

  viewer(user: AuthUser): CrmContactsViewer {
    const role = contactsRoleSchema.safeParse(user.role);
    if (!role.success) throw forbidden('contacts_forbidden');
    return { id: user.id, role: role.data, keys: user.permissions ?? [] };
  }

  /** 403 `code` unless the caller holds `key` (a second key a route's list cannot express). */
  needs(user: AuthUser, key: Permission, code: string): void {
    if (!can(user, key)) throw forbidden(code);
  }

  /** 403 contacts_forbidden unless the viewer could read a contact back (before a write). */
  assertReads(viewer: CrmContactsViewer): void {
    const missing = READ_KEYS[viewer.role].filter((k) => !viewer.keys.includes(k));
    if (missing.length > 0) throw forbidden('contacts_forbidden');
  }

  async assertSees(viewer: CrmContactsViewer, id: string): Promise<CrmVisibleRow> {
    const [seen] = await this.repo.visible(viewer.id, [id]);
    if (seen === undefined) throw notFound('contact_not_found');
    return seen;
  }

  /** Every id of a bulk, merge or view request, checked in ONE call; unseen ids: not_found. */
  async split(viewer: CrmContactsViewer, ids: readonly string[]): Promise<CrmSeenSplit> {
    const unique = [...new Set(ids)];
    const found = await this.repo.visible(viewer.id, unique);
    const seen = new Map(found.map((r) => [r.contact_id, r]));
    return {
      seen: unique.flatMap((id) => seen.get(id) ?? []),
      skipped: unique
        .filter((id) => !seen.has(id))
        .map((id) => ({ id, reason: 'not_found' as const })),
    };
  }
}
