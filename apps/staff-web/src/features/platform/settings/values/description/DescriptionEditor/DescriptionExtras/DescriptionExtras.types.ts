export interface DescriptionExtrasProps {
  /** An edited description can go back to the registry's text. */
  edited: boolean;
  saving: boolean;
  onRestore: () => void;
  alert?: string | undefined;
}
