/** sm 28 (schedule rows), md 36 (lists, headers), lg 64 (a person's page), xl 96 (the calls). */
export type AvatarSize = 'sm' | 'md' | 'row' | 'lg' | 'xl';

export interface AvatarProps {
  /** The person's name: the initials and the accessible name. */
  name: string;
  /** The tone seed (the person's id), so one person keeps one colour everywhere; else the name. */
  id?: string | null;
  /** The photo (a short-lived signed URL or a local preview); null/absent shows the initials. */
  src?: string | null;
  size?: AvatarSize;
  /** In a row that already reads the name: hidden from the screen reader (no double read). */
  decorative?: boolean;
}
