export interface ProofFieldsProps {
  /** The booking's invoice is the receipt, so nothing to upload. */
  invoiceId?: string;
  file: File | null;
  onFile: (file: File | null) => void;
  problem: string | null;
  /** Attachments are offered only for a bank payment. */
  bank: boolean;
  attachments: File[];
  onAttachments: (files: File[]) => void;
  maxBytes: number;
}
