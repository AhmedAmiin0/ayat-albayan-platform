import { Button, FormAlert, t } from '@ab/web-kit';
import { SelectFilterField as SelectField } from '@/components/table-toolbar/fields';
import type { LoadedSelectProps } from './LoadedSelect.types';

/** A select whose choices are read; a list that is not there yet is said under it. */
export function LoadedSelect(props: LoadedSelectProps) {
  return (
    <div className="grid gap-1.5">
      <SelectField {...props.select} />
      {props.waiting && (
        <p role="status" className="text-xs text-ink-2">
          {t.common.loading}
        </p>
      )}
      {props.failed && (
        <FormAlert>
          {props.failure}{' '}
          <Button type="button" variant="secondary" size="sm" onClick={props.onRetry}>
            {t.common.retry}
          </Button>
        </FormAlert>
      )}
    </div>
  );
}
