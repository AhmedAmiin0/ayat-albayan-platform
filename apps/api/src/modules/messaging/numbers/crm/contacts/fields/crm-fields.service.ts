import type { CrmField, CrmFieldCreate, CrmFieldPatch, CrmFields } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { badRequest, notFound } from '@/common/http/errors';
import { CrmContactsAccess } from '@/modules/messaging/numbers/crm/contacts/access';
import { CrmFieldsRepo } from '@/modules/messaging/numbers/crm/contacts/store';
import { choicesRefusal, fieldUpdateOf, patchOf, toField } from './crm-fields.mapper';

/**
 * The academy's custom fields (fields.manage writes, contacts.read reads). 409 field_name_taken
 * ignoring case and spaces; the kind is set once; archiving hides a field and keeps its values.
 * A field that is not a choice field accepts an empty choices list in a patch.
 */
@Injectable()
export class CrmFieldsService {
  constructor(
    private readonly access: CrmContactsAccess,
    private readonly repo: CrmFieldsRepo,
  ) {}

  async list(user: AuthUser): Promise<CrmFields> {
    this.access.viewer(user);
    return { items: (await this.repo.all()).map(toField) };
  }

  async create(body: CrmFieldCreate, user: AuthUser): Promise<CrmField> {
    const viewer = this.access.viewer(user);
    return toField(await this.repo.create({ ...body, by: viewer.id }));
  }

  async edit(input: { id: string; patch: CrmFieldPatch; user: AuthUser }): Promise<CrmField> {
    this.access.viewer(input.user);
    const field = await this.repo.one(input.id);
    if (field === null) throw notFound('field_not_found');
    const patch = patchOf(field, input.patch);
    const refusal = choicesRefusal(field, patch.choices);
    if (refusal !== null) throw badRequest(refusal);
    const update = fieldUpdateOf(patch, new Date().toISOString());
    if (Object.keys(update).length === 0) return toField(field);
    const saved = await this.repo.update(input.id, update);
    if (saved === null) throw notFound('field_not_found');
    return toField(saved);
  }
}
