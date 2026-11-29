import { openPackageConflict } from '@ab/client-core';
import { FormAlert, t } from '@ab/web-kit';
import type { OpenPackageAlertProps } from './OpenPackageAlert.types';

/** A save's failure; an identical open package (409) also offers the way to it (docs/65 DATA-5). */
export function OpenPackageAlert({ error, text, action }: OpenPackageAlertProps) {
  const id = openPackageConflict(error);
  if (id === null) return <FormAlert>{text}</FormAlert>;
  return (
    <FormAlert>
      <span className="grid justify-items-start gap-2">
        <span>{t.openPackage.duplicate}</span>
        {action(id)}
      </span>
    </FormAlert>
  );
}
