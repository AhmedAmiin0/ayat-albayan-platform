export interface UnsentForms {
  /** Report ids. */
  ids: ReadonlySet<string>;
  mark: (id: string) => void;
  clear: (id: string) => void;
}
