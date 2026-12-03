import type { AccountProfile } from '@ab/shared';

export interface AvatarSectionProps {
  profile: AccountProfile;
}

/** The part of an account action's state the section's error line reads. */
export interface ActionErrors {
  errors: { avatar?: string; form?: string };
}
