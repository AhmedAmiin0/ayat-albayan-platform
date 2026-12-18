import type {
  CrmContactLinks,
  CrmLinkedRecord,
  CrmLinkedRecords,
  CrmPickContactInput,
} from './contact-links.types';

// docs/77 §4, the TypeScript twin of crm_phone_links / crm_contact_ensure (migration
// 20261222000110): a phone that matches several records is one person. Order: guardian (second
// numbers included), then teacher, then lead. The contact keeps every link; the name is the first
// record's that has one.

const ORDER = ['guardian', 'teacher', 'lead'] as const;

const idOf = (record: CrmLinkedRecord | null): string | null => record?.id ?? null;

const firstName = (r: CrmLinkedRecords): string | null =>
  ORDER.map((kind) => r[kind]?.name).find((name) => typeof name === 'string') ?? null;

export const crmContactLinks = (r: CrmLinkedRecords): CrmContactLinks => ({
  guardian_id: idOf(r.guardian),
  teacher_id: idOf(r.teacher),
  lead_id: idOf(r.lead),
  display_name: firstName(r),
});

/** The contact a phone joins: the holder of its highest record, else its identity's, else none. */
export const crmPickContact = ({ holders, identity }: CrmPickContactInput): string | null =>
  holders.guardian ?? holders.teacher ?? holders.lead ?? identity;
