import type { StaffFile, StaffPapers } from '@ab/shared';

export interface PaperDialogProps {
  person: StaffFile;
  list: StaffPapers;
  /** The kind a missing paper asked for; null: the form starts with what is missing. */
  kindId: string | null;
  onClose: () => void;
}

export interface PaperValues {
  kind_id: string;
  file: File | null;
  title: string;
  valid_until: string;
  /** Only read for the paper of a contract. */
  contract_id: string;
  /** The older paper this one takes the place of, empty: none; null while nobody chose. */
  replaces: string | null;
}

/** The values as the fields show them, which is also how they are sent. */
export interface ShownPaperValues extends PaperValues {
  replaces: string;
  /** It has the contract's last day and none of its own. */
  ofContract: boolean;
}
