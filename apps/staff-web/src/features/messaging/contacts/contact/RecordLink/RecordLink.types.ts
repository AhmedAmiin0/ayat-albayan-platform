/** A linked academy record and how today's admin pages find it. */
export type RecordRef =
  | { kind: 'student'; id: string }
  | { kind: 'teacher'; id: string }
  | { kind: 'lead'; q: string };

export interface RecordLinkProps {
  record: RecordRef;
  label: string;
  /** Sales has no admin pages to open: the record is named, not linked. */
  linked: boolean;
}
