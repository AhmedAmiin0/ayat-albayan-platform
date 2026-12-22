export interface MapRow {
  key: string;
  column: string;
  sample: string;
  value: string;
  status: string;
  /** A warning tone when the sample does not fit the field; empty otherwise. */
  statusTone: string;
  label: string;
  pick: (value: string) => void;
}

export interface MapTableProps {
  rows: readonly MapRow[];
  targets: readonly { value: string; label: string }[];
}
