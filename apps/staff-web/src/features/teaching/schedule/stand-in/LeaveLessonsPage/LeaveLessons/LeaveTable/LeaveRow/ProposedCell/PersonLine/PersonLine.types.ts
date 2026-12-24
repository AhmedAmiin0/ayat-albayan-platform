export interface PersonLineProps {
  id: string;
  name: string;
  photo?: string | null | undefined;
  /** Why this person, or what stays as it is. */
  note: string;
}
