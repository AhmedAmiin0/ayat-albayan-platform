import type { CrmContactLinkIds, CrmContactRow, CrmInboxPerson } from '../../../messaging';
import { contactType } from '../../../messaging';

const NO_LINKS: CrmContactLinkIds = { lead_id: null, guardian_id: null, teacher_id: null };
const LEAD = 'e1000000-0000-4000-8000-000000000001';
const GUARDIAN = 'e1000000-0000-4000-8000-000000000002';
const TEACHER = 'e1000000-0000-4000-8000-000000000003';

const BASE: CrmContactRow = {
  id: 'c2000000-0000-4000-8000-000000000001',
  name: 'جهة اتصال تجريبية',
  type: 'contact',
  links: NO_LINKS,
  phones: ['+966500000101'],
  handles: [],
  channels: ['whatsapp'],
  stage: null,
  student_code: null,
  tag_ids: [],
  owner: null,
  last_contact_at: '2026-12-18T07:05:00.000Z',
};

interface ContactRowBuilder {
  lead: () => ContactRowBuilder;
  guardian: () => ContactRowBuilder;
  teacherOnly: () => ContactRowBuilder;
  handleOnly: () => ContactRowBuilder;
  tagged: (ids: string[]) => ContactRowBuilder;
  ownedBy: (person: CrmInboxPerson | null) => ContactRowBuilder;
  build: () => CrmContactRow;
}

const linked = (row: CrmContactRow, links: CrmContactLinkIds): CrmContactRow => ({
  ...row,
  links,
  type: contactType(links),
});

/** One person of GET /crm/contacts: `aContactRow().guardian().tagged([tag.id]).build()`. */
export function aContactRow(row: CrmContactRow = BASE): ContactRowBuilder {
  return {
    lead: () => aContactRow({ ...linked(row, { ...row.links, lead_id: LEAD }), stage: 'lead:new' }),
    guardian: () =>
      aContactRow({
        ...linked(row, { ...row.links, guardian_id: GUARDIAN }),
        stage: 'student:active',
        student_code: 'AB-0001',
      }),
    teacherOnly: () =>
      aContactRow({
        ...linked(row, { ...NO_LINKS, teacher_id: TEACHER }),
        stage: null,
        student_code: null,
      }),
    handleOnly: () =>
      aContactRow({
        ...row,
        phones: [],
        handles: [{ channel: 'instagram', handle: 'test.handle' }],
        channels: ['instagram'],
      }),
    tagged: (tag_ids) => aContactRow({ ...row, tag_ids }),
    ownedBy: (owner) => aContactRow({ ...row, owner }),
    build: () => row,
  };
}
