import { Button } from '@ab/web-kit';
import type { CsvButtonProps } from './CsvButton.types';
import { useCsvButton } from './use-csv-button';

/** Drawn only for who holds `exports.read`: the server refuses the file to everyone else. */
export function CsvButton({ label, disabled = false, onClick }: CsvButtonProps) {
  const { canExport } = useCsvButton();
  if (!canExport) return null;
  return (
    <Button type="button" variant="secondary" disabled={disabled} onClick={onClick}>
      {label}
    </Button>
  );
}
