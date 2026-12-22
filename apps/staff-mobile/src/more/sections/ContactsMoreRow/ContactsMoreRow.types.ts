import type { Href } from 'expo-router';
import type { Can } from '@ab/mobile-kit';

export interface ContactsMoreRowProps {
  /** The More screen's permission check. */
  can: Can;
  /** This tree's list: /more/contacts or /sales/more/contacts. */
  href: Href;
}
