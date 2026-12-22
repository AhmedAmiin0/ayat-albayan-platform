export interface MapRow {
  key: string;
  column: string;
  sample: string;
  value: string;
  status: string;
  label: string;
  pick: (value: string) => void;
}

export interface MapTableProps {
  rows: readonly MapRow[];
  targets: readonly { value: string; label: string }[];
}
