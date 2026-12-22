import { z } from 'zod';

/** Which staff app shows the contacts: its links stay inside that app's routes. */
const CONTACTS_BASES = ['admin', 'sales'] as const;
const contactsBaseSchema = z.enum(CONTACTS_BASES);
export type ContactsBase = z.infer<typeof contactsBaseSchema>;
