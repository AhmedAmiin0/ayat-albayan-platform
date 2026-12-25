import { Button, FormAlert, t } from '@ab/web-kit';
import { CampaignFromPicks } from '@/features/crm/campaigns';
import type { BulkBarProps } from './BulkBar.types';
import { BulkPicker } from './BulkPicker';
import { BulkResult } from './BulkResult';
import { MergeDialog } from './MergeDialog';
import { useBulkBar } from './use-bulk-bar';

/** Only actions whose key the viewer holds; Campaign needs the campaigns section and its key. */
export function BulkBar(props: BulkBarProps) {
  const v = useBulkBar(props);
  if (!v.shown) return null;
  return (
    <section aria-label={t.crm.contacts.web.bulk.label} className="mb-3 grid gap-2">
      {v.hasPicked && (
        <div className="flex flex-wrap items-center gap-2 rounded-md bg-lapis-wash px-3 py-2">
          <span className="text-sm font-semibold text-lapis">{v.count}</span>
          {v.actions.map((a) => (
            <Button
              key={a.action}
              variant="secondary"
              size="sm"
              aria-pressed={v.action === a.action}
              onClick={() => v.choose(a.action)}
            >
              {a.label}
            </Button>
          ))}
          <CampaignFromPicks ids={props.picked.map((r) => r.id)} />
          <Button variant="ghost" size="sm" onClick={props.onClear}>
            {t.crm.contacts.web.bulk.clear}
          </Button>
          {props.full && <span className="text-xs text-ink-2">{props.full}</span>}
        </div>
      )}
      {v.picker && (
        <BulkPicker
          label={v.picker.label}
          options={v.picker.options}
          value={v.value}
          onChange={v.setValue}
          onApply={v.apply}
          disabled={!v.canApply}
        />
      )}
      {v.barError && <FormAlert>{v.barError}</FormAlert>}
      {v.merging && (
        <MergeDialog
          rows={v.merging}
          busy={v.busy}
          error={v.error}
          onMerge={v.merge}
          onClose={v.cancel}
        />
      )}
      {v.result && <BulkResult result={v.result} onDismiss={v.dismiss} />}
    </section>
  );
}
