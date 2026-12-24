import type { CrmContactLinkIds, CrmContactType, CrmNameSource } from '../contracts';

type Official = Extract<CrmContactType, CrmNameSource>;

// docs/77 «Official records win»: the highest linked record names the contact and gives its type,
// in the order crm_contact_ensure links them.
const ORDER: readonly (readonly [keyof CrmContactLinkIds, Official])[] = [
  ['guardian_id', 'guardian'],
  ['teacher_id', 'teacher'],
  ['lead_id', 'lead'],
];

const official = (links: CrmContactLinkIds): Official | null =>
  ORDER.find(([link]) => links[link] !== null)?.[1] ?? null;

/** The plain «contact» type when no record is linked. */
export const contactType = (links: CrmContactLinkIds): CrmContactType =>
  official(links) ?? 'contact';

/** A typed name counts only while no official record names the contact. */
export const nameSource = (links: CrmContactLinkIds): CrmNameSource => official(links) ?? 'typed';
