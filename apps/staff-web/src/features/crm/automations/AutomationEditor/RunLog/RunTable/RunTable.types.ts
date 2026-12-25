export interface RunTableRow {
  id: string;
  name: string;
  state: string;
  tone: 'ok' | 'act' | 'bad' | 'neutral';
  reason: string;
  started: string;
}

export interface RunTableProps {
  rows: readonly RunTableRow[];
}
