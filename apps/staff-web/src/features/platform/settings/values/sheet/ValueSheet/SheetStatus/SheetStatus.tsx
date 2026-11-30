import { t } from '@ab/web-kit';
import type { SheetStatusProps } from './SheetStatus.types';

export function SheetStatus({ status }: SheetStatusProps) {
  return (
    <>
      {status === 'moved' && <p className="text-sm text-ink-2">{t.settingsValues.moved}</p>}
      {status === 'saving' && (
        <span role="status" className="text-sm font-semibold text-ink-2">
          {t.settingsValues.saving}
        </span>
      )}
    </>
  );
}
