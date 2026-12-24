import { Button } from '@ab/web-kit/components/ui/form/Button';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { OpenButtonProps } from './OpenButton.types';

export function OpenButton({ about, onOpen }: OpenButtonProps) {
  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      aria-label={`${t.lessonFiles.open} · ${about}`}
      onClick={onOpen}
    >
      {t.lessonFiles.open}
    </Button>
  );
}
