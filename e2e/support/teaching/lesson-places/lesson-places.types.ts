/** A weekly course of one child, and a child of another family with a package of their own. */
export interface SharedWorld {
  actor: string;
  teacher: string;
  first: string;
  added: string;
  firstPackage: string;
  addedPackage: string;
  rule: string;
  /** Three weekly lessons ahead. */
  lessons: [string, string, string];
}

export interface PlaceAsk {
  action?: 'add' | 'remove';
  scope?: 'one' | 'remaining';
  lesson?: string;
  student?: string;
  counted?: boolean;
  requestId?: string;
  /** What the screen showed, where it differs from the rows. */
  seen?: Partial<PlaceSeen>;
  messages?: { guardian_id: string; phone_e164: string; template_key: string }[];
}

export interface PlaceSeen {
  starts_at: string;
  ends_at: string;
  teacher_id: string;
  rule_id: string | null;
  student_ids: string[];
  lessons: number;
}
