import { Button, FormAlert, SectionHeader, Toast, t } from '@ab/web-kit';
import { ChangePlanDialog } from './ChangePlanDialog';
import type { PricePlanSectionProps } from './PricePlanSection.types';
import { usePricePlanSection } from './use-price-plan-section';

/** The student keeps the version of their first package until an admin moves them. */
export function PricePlanSection(props: PricePlanSectionProps) {
  const v = usePricePlanSection(props);
  if (!v.allowed) return null;
  return (
    <section aria-labelledby={v.headingId} className="grid gap-2 border-b border-rule pb-4">
      <SectionHeader
        id={v.headingId}
        title={t.priceVersions.plan.title}
        action={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={!v.plan}
            onClick={v.openDialog}
          >
            {t.priceVersions.plan.change}
          </Button>
        }
      />
      {v.failed && <FormAlert>{t.common.loadFailed}</FormAlert>}
      {v.plan && (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:max-w-md">
          <dt className="text-ink-3">{t.priceVersions.plan.pinned}</dt>
          <dd className="font-semibold text-ink">{v.pinned}</dd>
          <dt className="text-ink-3">{t.priceVersions.plan.latest}</dt>
          <dd className="text-ink">{v.latest}</dd>
        </dl>
      )}
      {v.unpinned && <p className="text-sm text-ink-3">{t.priceVersions.plan.notPinnedHint}</p>}
      {v.open && v.plan && (
        <ChangePlanDialog
          studentId={props.studentId}
          plan={v.plan}
          onClose={v.closeDialog}
          onChanged={v.changed}
        />
      )}
      {v.notice && <Toast message={v.notice} onDismiss={v.dismiss} />}
    </section>
  );
}
