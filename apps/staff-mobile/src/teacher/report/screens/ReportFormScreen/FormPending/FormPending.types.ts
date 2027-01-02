export interface FormPendingProps {
  failed: boolean;
  /** Why it failed, when the API said so. */
  problem: string | undefined;
  back: () => void;
  retry: () => void;
}
