import { Button, FormAlert, locale, t } from '@ab/web-kit';
import type { DescriptionExtrasProps } from './DescriptionExtras.types';

export function DescriptionExtras({ edited, saving, onRestore, alert }: DescriptionExtrasProps) {
  return (
    <>
      {edited && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="justify-self-start"
          disabled={saving}
          onClick={onRestore}
        >
          {t.settingsValues.describe.restore}
        </Button>
      )}
      {locale === 'en' && (
        <p className="text-xs text-ink-3">{t.settingsValues.describe.englishNote}</p>
      )}
      {alert && <FormAlert>{alert}</FormAlert>}
    </>
  );
}
