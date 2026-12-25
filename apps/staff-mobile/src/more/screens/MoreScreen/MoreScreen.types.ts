import type { Permission } from '@ab/catalog';

export interface MoreScreenProps {
  can?: (permission: Permission) => boolean;
  /** The base role is admin (campaigns are the admin base's only). */
  admin?: boolean;
}
