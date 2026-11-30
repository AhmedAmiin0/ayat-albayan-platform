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
  const { ctl, custom, describing } = view;
  return (
    <ValuesContext.Provider value={ctl.api}>
      <ValuesBody
        search={search}
        onSearch={onSearch}
        loading={view.loading}
        failed={view.failed}
        onRetry={view.retry}
        custom={custom}
      />
      <p aria-live="polite" className="sr-only">
        {ctl.said}
      </p>
      {ctl.pending && (
        <ConfirmValueDialog pending={ctl.pending} onYes={ctl.confirm} onClose={ctl.cancel} />
      )}
      {describing && (
        <DescriptionDialog
          target={describing}
          entry={ctl.api.entry(describing.key)}
          rights={view.rights}
          onClose={view.stopDescribing}
          onDone={ctl.api.announce}
        />
      )}
      <CustomDialogs custom={custom} />
      <ValuesToasts
        note={ctl.note}
        onDismiss={ctl.dismissNote}
        onUndo={ctl.undo}
        customNote={view.customNote}
        onDismissCustom={view.dismissCustomNote}
      />
      {renderGuard?.(view.dirtyNames)}
    </ValuesContext.Provider>
  );
}
