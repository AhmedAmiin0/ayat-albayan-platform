import { t } from '@ab/web-kit';
import {
  GroupEmpty,
  ValuesEmpty,
  ValuesLoadError,
} from '@/features/platform/settings/values/ValuesStates';
import { ValuesTable } from '@/features/platform/settings/values/ValuesTable';
import type { ValuesContentProps } from './ValuesContent.types';

/** The column beside the group list: the load errors, the empty states or the table. */
export function ValuesContent(props: ValuesContentProps) {
  const { panels, onClear } = props;
  return (
    <div className="min-w-0">
      {panels.loadError && <ValuesLoadError onRetry={props.onRetry} />}
      {panels.customError && (
        <ValuesLoadError onRetry={props.onRetryCustom} message={t.config.custom.loadError} />
      )}
      {panels.empty && <ValuesEmpty onClear={onClear} />}
      {panels.groupEmpty && <GroupEmpty />}
      {panels.table && (
        <ValuesTable
          caption={props.caption}
          note={props.note}
          rows={props.rows}
          env={props.env}
          loading={props.busy}
        />
      )}
      {panels.clear && (
        <button
          type="button"
          onClick={onClear}
          className="mt-3 min-h-11 text-sm font-semibold text-lapis underline underline-offset-4 sm:min-h-8"
        >
          {t.settingsValues.clearSearch}
        </button>
      )}
    </div>
  );
}
