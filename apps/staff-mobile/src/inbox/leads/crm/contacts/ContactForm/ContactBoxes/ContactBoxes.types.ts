import type { ContactDraft } from '@/inbox/leads/crm/contacts/ContactForm/ContactForm.types';

export interface ContactBoxesProps {
  form: ContactDraft;
  onChange: (patch: Partial<ContactDraft>) => void;
  /** An official record names the contact: no name box. */
  nameShown: boolean;
  /** A new contact only: a number is never retyped on an edit. */
  phoneShown: boolean;
}
