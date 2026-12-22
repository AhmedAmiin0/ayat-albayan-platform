import type { CrmContactCreate, CrmContactDetail, CrmContactEdit, CrmHandle } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { badRequest, conflict } from '@/common/http/errors';
import { CrmAssignRule, CrmContactsAccess } from '@/modules/messaging/numbers/crm/contacts/access';
import { CrmContactWritesRepo } from '@/modules/messaging/numbers/crm/contacts/store';
import { CrmContactDetailReader } from './crm-contact-detail.reader';

const TAKEN = 'taken';

/**
 * POST and PATCH /crm/contacts (docs/77-crm-contacts-plan «Nothing is sent», «Official records
 * win»). Every write goes through its SQL function, which emits the event; nothing is sent, no
 * lead is made and no official record is written. A handle lives in contact_handles only.
 *
 * Handles are checked in one read BEFORE any write, so a taken handle (409 handle_taken) or a
 * number another contact holds (409 phone_taken) leaves nothing half written. Only a race with
 * another writer between that read and the write can still find a handle taken; then the
 * contact stays as written and the answer is the same 409.
 */
@Injectable()
export class CrmContactWritesService {
  constructor(
    private readonly access: CrmContactsAccess,
    private readonly assign: CrmAssignRule,
    private readonly writes: CrmContactWritesRepo,
    private readonly reader: CrmContactDetailReader,
  ) {}

  async create(body: CrmContactCreate, user: AuthUser): Promise<CrmContactDetail> {
    const viewer = this.access.viewer(user);
    const phone = body.phone ?? null;
    const owner = await this.ownerOf(body, user);
    await this.assertFree({ phone, handles: body.handles, self: null });
    const id = await this.writes.create({ name: body.name ?? null, phone, by: viewer.id, owner });
    await this.addHandles(id, body.handles);
    return this.reader.detail(viewer, id);
  }

  /** An owner needs a number (a chat row to own) and the assign rule's key. */
  private async ownerOf(body: CrmContactCreate, user: AuthUser): Promise<string | null> {
    if (body.owner_id === undefined) return null;
    if (body.phone === undefined) throw badRequest('owner_needs_phone');
    await this.assign.check(user, body.owner_id);
    return body.owner_id;
  }

  async edit(input: { id: string; body: CrmContactEdit; user: AuthUser }) {
    const { id, body } = input;
    const viewer = this.access.viewer(input.user);
    await this.access.assertSees(viewer, id);
    await this.assertFree({ phone: null, handles: body.add_handles, self: id });
    if (body.name !== undefined) await this.writes.rename({ id, name: body.name, by: viewer.id });
    await Promise.all(
      body.remove_handles.map((handle) => this.writes.removeHandle({ contact: id, handle })),
    );
    await this.addHandles(id, body.add_handles);
    return this.reader.detail(viewer, id);
  }

  /** One read for the handles, one for the number; `self` may already hold them. */
  private async assertFree(input: {
    phone: string | null;
    handles: readonly CrmHandle[];
    self: string | null;
  }): Promise<void> {
    const [owners, phoneOwner] = await Promise.all([
      this.writes.handleOwners(input.handles),
      input.phone === null ? Promise.resolve(null) : this.writes.phoneOwner(input.phone),
    ]);
    if (owners.some((o) => o.contact_id !== input.self)) throw conflict('handle_taken');
    if (phoneOwner !== null) throw conflict('phone_taken');
  }

  /** At most four handles (the schema's cap), written together. */
  private async addHandles(contact: string, handles: readonly CrmHandle[]): Promise<void> {
    const results = await Promise.all(
      handles.map((handle) => this.writes.addHandle({ contact, handle })),
    );
    if (results.includes(TAKEN)) throw conflict('handle_taken');
  }
}
