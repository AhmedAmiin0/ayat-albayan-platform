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
 * Everything is checked BEFORE any write: a non-admin needs contacts.read and inbox.read (or
 * the contact written could not be read back), a taken handle is 409 handle_taken and a number
 * a contact, a teacher or the academy (one of its own numbers) holds is 409 phone_taken. A
 * create writes its handles in the same transaction, so a handle taken in a race rolls it back
 * with the same 409. An edit's handles are written one by one after the check.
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
    this.access.assertReads(viewer);
    const phone = body.phone ?? null;
    const owner = await this.ownerOf(body, user);
    await this.assertFree({ phone, handles: body.handles, self: null });
    const name = body.name ?? null;
    const id = await this.writes.create({
      name,
      phone,
      by: viewer.id,
      owner,
      handles: body.handles,
    });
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

  /** One read for the handles, one round for the number; `self` may already hold them. */
  private async assertFree(input: {
    phone: string | null;
    handles: readonly CrmHandle[];
    self: string | null;
  }): Promise<void> {
    const [owners, phoneTaken] = await Promise.all([
      this.writes.handleOwners(input.handles),
      input.phone === null ? Promise.resolve(false) : this.writes.phoneTaken(input.phone),
    ]);
    if (owners.some((o) => o.contact_id !== input.self)) throw conflict('handle_taken');
    if (phoneTaken) throw conflict('phone_taken');
  }

  /** At most four handles (the schema's cap), written together. */
  private async addHandles(contact: string, handles: readonly CrmHandle[]): Promise<void> {
    const results = await Promise.all(
      handles.map((handle) => this.writes.addHandle({ contact, handle })),
    );
    if (results.includes(TAKEN)) throw conflict('handle_taken');
  }
}
