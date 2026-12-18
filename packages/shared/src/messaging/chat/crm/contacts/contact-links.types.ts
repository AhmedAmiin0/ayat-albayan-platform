export interface CrmLinkedRecord {
  id: string;
  name: string | null;
}

export interface CrmLinkedRecords {
  guardian: CrmLinkedRecord | null;
  teacher: CrmLinkedRecord | null;
  lead: CrmLinkedRecord | null;
}

export interface CrmContactLinks {
  guardian_id: string | null;
  teacher_id: string | null;
  lead_id: string | null;
  display_name: string | null;
}

/** Contact ids holding each of the phone's records, and the phone's own identity's contact. */
export interface CrmPickContactInput {
  holders: { guardian: string | null; teacher: string | null; lead: string | null };
  identity: string | null;
}
