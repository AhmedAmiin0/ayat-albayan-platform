import type { Href } from 'expo-router';
import type { Can } from '@ab/mobile-kit';

export interface CrmRow {
  title: string;
  href: Href;
}

/** Who reads the More screen: their keys and whether their base role is admin. */
export interface Who {
  can: Can;
  admin: boolean;
}
