import { Button, t } from '@ab/web-kit';
import type { ExportButtonProps } from './ExportButton.types';

export function ExportButton({ req, label, busy, onRun }: ExportButtonProps) {
  return (
    <Button
      variant="secondary"
      size="sm"
      disabled={busy !== null}
      aria-label={`${t.exports.download}: ${label}`}
      onClick={() => void onRun(req)}
    >
      {busy === req.kind ? t.exports.preparing : t.exports.download}
    </Button>
  );
}
