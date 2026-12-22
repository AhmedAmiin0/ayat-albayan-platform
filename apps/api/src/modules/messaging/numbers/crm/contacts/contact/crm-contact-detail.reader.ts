import type { CrmContactDetail } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { notFound } from '@/common/http/errors';
import {
  CrmContactsAccess,
  type CrmContactsViewer,
} from '@/modules/messaging/numbers/crm/contacts/access';
import {
  CrmContactPartsRepo,
  CrmContactsRepo,
  type CrmVisibleRow,
} from '@/modules/messaging/numbers/crm/contacts/store';
import { CrmSectionGate } from '@/modules/messaging/numbers/crm/gate';
import { stageOf, toContactDetail } from './crm-contact-detail.mapper';

const showsNotes = (viewer: CrmContactsViewer, inboxOn: boolean): boolean =>
  inboxOn && viewer.keys.includes('inbox.notes');

/**
 * One contact as the panel shows it (docs/77-crm-contacts-plan «Two independent switches»): the
 * chats' status only while the inbox section is on, the internal notes only then and with
 * inbox.notes; the owner always. The links, name_source and student_ids let the screen open
 * today's guardian, teacher, lead and student pages; this reads them and never writes them.
 */
@Injectable()
export class CrmContactDetailReader {
  constructor(
    private readonly access: CrmContactsAccess,
    private readonly repo: CrmContactsRepo,
    private readonly parts: CrmContactPartsRepo,
    private readonly gate: CrmSectionGate,
  ) {}

  async detail(viewer: CrmContactsViewer, id: string): Promise<CrmContactDetail> {
    return this.read(viewer, await this.access.assertSees(viewer, id));
  }

  private async read(viewer: CrmContactsViewer, seen: CrmVisibleRow): Promise<CrmContactDetail> {
    const id = seen.contact_id;
    const [contact, phones, handles, tagIds, values, chats, inboxOn] = await Promise.all([
      this.repo.contact(id),
      this.parts.phones([id]),
      this.parts.handles(id),
      this.parts.tagIds(id),
      this.parts.values(id),
      this.parts.chats(id),
      this.gate.on('inbox'),
    ]);
    if (contact === null) throw notFound('contact_not_found');
    const notesOn = showsNotes(viewer, inboxOn);
    const [students, lead, notes] = await Promise.all([
      this.repo.students(contact.guardian_id),
      this.repo.leadStatus(contact.lead_id),
      notesOn ? this.parts.notes(chats.map((c) => c.id)) : Promise.resolve([]),
    ]);
    const people = await this.repo.names([
      seen.owner_id,
      ...chats.map((c) => c.assignee_id),
      ...notes.map((n) => n.author_id),
    ]);
    const links = {
      lead_id: contact.lead_id,
      guardian_id: contact.guardian_id,
      teacher_id: contact.teacher_id,
    };
    const row = {
      ...{ id, display_name: contact.display_name, links, handles, tag_ids: tagIds },
      phones: phones.get(id) ?? [],
      stage: stageOf(students, lead),
      student_code: students[0]?.code ?? null,
      owner_id: seen.owner_id,
      last_contact_at: seen.last_contact_at,
    };
    const serverNow = new Date().toISOString();
    return toContactDetail({
      ...{ row, values, chats, notes, students, people },
      ...{ inboxOn, notesOn, serverNow },
    });
  }
}
