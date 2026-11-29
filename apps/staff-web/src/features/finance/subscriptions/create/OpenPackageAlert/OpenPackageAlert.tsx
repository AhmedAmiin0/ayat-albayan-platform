import { openPackageConflict } from '@ab/client-core';
import { Button, FormAlert, t } from '@ab/web-kit';
import type { OpenPackageAlertProps } from './OpenPackageAlert.types';

/** A save's failure; an identical open package (409) also offers to open it (docs/65 DATA-5). */
export function OpenPackageAlert({ error, text, onOpen }: OpenPackageAlertProps) {
  const id = openPackageConflict(error);
  if (id === null) return <FormAlert>{text}</FormAlert>;
  return (
    <FormAlert>
      <span className="grid gap-2">
        <span>{t.openPackage.duplicate}</span>
        <Button type="button" variant="secondary" size="sm" onClick={() => onOpen(id)}>
          {t.openPackage.open}
        </Button>
      </span>
    </FormAlert>
  );
}
