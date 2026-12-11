export interface InvoiceStudent {
  id: string;
  name: string;
  code: string;
}

export interface InvoiceRowOut {
  id: string;
  rule_id: string | null;
  kind: 'package' | 'makeup';
  storage_path: string;
  mime: string;
  size_bytes: number;
  source: 'upload' | 'whatsapp';
  created_at: string;
  students: InvoiceStudent[];
}

interface FetchedStudent {
  id: string;
  name: string;
  code: string | null;
  guardian_id: string;
}

/** An invoice row as the repo selects it: the rule's students and its invoices' families. */
export interface InvoiceFetched {
  id: string;
  rule_id: string | null;
  kind: 'trial' | 'package' | 'makeup';
  guardian_id: string | null;
  storage_path: string;
  mime: string;
  size_bytes: number;
  source: string;
  created_at: string;
  rule: {
    schedule_rule_students: { student: FetchedStudent | null }[];
    invoices: { guardian_id: string | null }[];
  } | null;
}
