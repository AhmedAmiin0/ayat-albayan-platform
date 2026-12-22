import type { Href } from 'expo-router';
import type { RecordLink } from '@/inbox/leads/crm/contacts/ContactScreen/ContactScreen.types';

export interface ContactHeadProps {
  id: string;
  name: string;
  /** Where the name comes from: an official record wins over a typed one. */
  source: string;
  type: string;
  stage: string | null;
  owner: string | null;
  links: readonly RecordLink[];
  onGo: (href: Href) => void;
}
