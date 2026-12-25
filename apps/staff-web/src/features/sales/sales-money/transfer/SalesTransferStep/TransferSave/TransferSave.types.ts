export interface TransferSaveProps {
  formId: string;
  /** A package is picked. */
  ready: boolean;
  saving: boolean;
  family: {
    /** A new transfer waits until the family's list is current. */
    waits: boolean;
    problem: string | null;
    readAgain: () => void;
  };
}
