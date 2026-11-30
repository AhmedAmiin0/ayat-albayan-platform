import { CustomDialogs } from '@/features/platform/custom-config';
import { DescriptionDialog } from '@/features/platform/settings/values/description/DescriptionDialog';
import { ConfirmValueDialog } from '@/features/platform/settings/values/sheet/ConfirmValueDialog';
import { ValuesBody } from '@/features/platform/settings/values/ValuesBody';
import { ValuesContext } from '@/features/platform/settings/values/values-context';
import type { ValuesViewProps } from './ValuesView.types';
import { ValuesToasts } from './ValuesToasts';
import { useValuesView } from './use-values-view';

/** One group per view (docs/26b §2), each row saves on its own; editors need settings.write. */
export function ValuesView({ search, onSearch, renderGuard }: ValuesViewProps) {
  const view = useValuesView();
  return (
    <ValuesContext.Provider value={view.ctl.api}>
      <ValuesBody
        search={search}
        onSearch={onSearch}
        loading={view.loading}
        failed={view.failed}
        onRetry={view.retry}
        custom={view.custom}
      />
      <p aria-live="polite" className="sr-only">
        {view.ctl.said}
      </p>
      {view.ctl.pending && (
        <ConfirmValueDialog
          pending={view.ctl.pending}
          onYes={view.ctl.confirm}
          onClose={view.ctl.cancel}
        />
      )}
      {view.describing && (
        <DescriptionDialog
          target={view.describing}
          entry={view.ctl.api.entry(view.describing.key)}
          rights={view.rights}
          onClose={view.stopDescribing}
          onDone={view.ctl.api.announce}
        />
      )}
      <CustomDialogs custom={view.custom} />
      <ValuesToasts
        note={view.ctl.note}
        onDismiss={view.ctl.dismissNote}
        onUndo={view.ctl.undo}
        customNote={view.customNote}
        onDismissCustom={view.dismissCustomNote}
      />
      {renderGuard?.(view.dirtyNames)}
    </ValuesContext.Provider>
  );
}
