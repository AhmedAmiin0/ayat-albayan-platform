export type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';

export interface AvatarProps {
  /** Whose circle: the initials, the accessible name and (without `id`) the tone seed. */
  name: string;
  /** The person's id: seeds the tone, so a person keeps one colour on every screen. */
  id?: string | null;
  /**
   * A signed photo URL or a local preview; null/undefined (or a failed load) shows the initials.
   */
  src?: string | null;
  /** Overrides the accessible name. */
  alt?: string;
  /** The name is already beside it: hidden from assistive tech. */
  decorative?: boolean;
  /** `xl` (96 px) is for the call screens and the account photo. */
  size?: AvatarSize;
  className?: string;
}

export interface AvatarView {
  /** The round frame's classes, shared by the photo and the initials. */
  frame: string;
  /** The photo to show; null shows the initials (none given, or it failed to load). */
  photo: string | null;
  /** The photo's alt text; '' when decorative. */
  label: string;
  onError: () => void;
}
