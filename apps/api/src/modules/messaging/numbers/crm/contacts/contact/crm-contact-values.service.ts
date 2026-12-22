import { parseFieldValue } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { badRequest, notFound } from '@/common/http/errors';
import { CrmContactsAccess } from '@/modules/messaging/numbers/crm/contacts/access';
import {
  CrmContactWritesRepo,
  CrmFieldsRepo,
  CrmTagsRepo,
} from '@/modules/messaging/numbers/crm/contacts/store';

interface TagCall {
  id: string;
  tagId: string;
  user: AuthUser;
}

interface ValueCall {
  id: string;
  fieldId: string;
  value: string | null;
  user: AuthUser;
}

/**
 * One contact's tags and field values (contacts.edit). An archived tag or field takes no new
 * value (404); a value is checked by its field's kind with the same code the import uses.
 */
@Injectable()
export class CrmContactValuesService {
  constructor(
    private readonly access: CrmContactsAccess,
    private readonly writes: CrmContactWritesRepo,
    private readonly tags: CrmTagsRepo,
    private readonly fields: CrmFieldsRepo,
  ) {}

  async tag({ id, tagId, user }: TagCall): Promise<void> {
    const viewer = this.access.viewer(user);
    const [, live] = await Promise.all([
      this.access.assertSees(viewer, id),
      this.tags.live([tagId]),
    ]);
    if (!live.has(tagId)) throw notFound('tag_not_found');
    await this.writes.tag({ ids: [id], tag: tagId, by: viewer.id });
  }

  async untag({ id, tagId, user }: TagCall): Promise<void> {
    const viewer = this.access.viewer(user);
    await this.access.assertSees(viewer, id);
    await this.writes.untag({ ids: [id], tag: tagId, by: viewer.id });
  }

  /** null clears; otherwise 400 invalid_field_value when the text does not fit the kind. */
  async value({ id, fieldId, value, user }: ValueCall): Promise<void> {
    const viewer = this.access.viewer(user);
    const [, field] = await Promise.all([
      this.access.assertSees(viewer, id),
      this.fields.one(fieldId),
    ]);
    if (field?.archived_at !== null) throw notFound('field_not_found');
    const parsed =
      value === null ? { ok: true as const, value: null } : parseFieldValue(field, value);
    if (!parsed.ok) throw badRequest('invalid_field_value');
    await this.writes.setValue({ id, field: fieldId, value: parsed.value, by: viewer.id });
  }
}
