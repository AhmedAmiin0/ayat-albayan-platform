import type { TrialDraft } from '@/booking/trial/lib/draft';

export type Contact = Pick<
  TrialDraft,
  | 'studentName'
  | 'age'
  | 'studentGender'
  | 'guardianName'
  | 'phone'
  | 'tz'
  | 'source'
  | 'contactIsSelf'
  | 'durationMin'
>;

export interface ContactStepProps {
  value: Contact;
  /** A trial asks the duration here; a package asks it on its own step. */
  withDuration: boolean;
  onChange: (patch: Partial<Contact>) => void;
  onNext: () => void;
}

/** A part of the form: the draft, its patch and whether Next was pressed once. */
export interface ContactPartProps {
  value: Contact;
  onChange: (patch: Partial<Contact>) => void;
  tried: boolean;
}
