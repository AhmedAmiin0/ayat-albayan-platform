export interface TransferSaveProps {
  formId: string;
  /** A package is picked and its transfer can be sent. */
  ready: boolean;
  saving: boolean;
  family: {
    /** A new transfer waits until the family's list is current. */
    waits: boolean;
    problem: string | null;
    readAgain: () => void;
  };
}
