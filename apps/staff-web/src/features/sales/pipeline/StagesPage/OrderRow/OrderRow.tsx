import { Button, t } from '@ab/web-kit';
import { spoken } from '@/features/sales/pipeline/StagesPage/stages-page.helpers';
import type { OrderRowProps } from './OrderRow.types';
import { ORDER_HEADINGS } from './order-row.helpers';

/** One pipeline or stage: its name, its open deals, up and down (44 px), rename, archive. */
export function OrderRow({ target, level, detail, first, last, actions }: OrderRowProps) {
  const { tag: Heading, size } = ORDER_HEADINGS[level];
  const name = target.name;
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <div className="grid min-w-0 flex-1 basis-48 gap-0.5">
        <Heading className={`${size} min-w-0 max-w-full wrap-anywhere`}>{name}</Heading>
        {detail !== null && <span className="text-xs text-ink-3">{detail}</span>}
      </div>
      <div className="flex gap-2">
        <Button
          variant="secondary"
          size="lg"
          aria-label={spoken(t.crm.pipeline.stagesPage.upSpoken, name)}
          disabled={first || actions.busy}
          onClick={() => actions.onShift(target, true)}
        >
          {t.crm.pipeline.stagesPage.up}
        </Button>
        <Button
          variant="secondary"
          size="lg"
          aria-label={spoken(t.crm.pipeline.stagesPage.downSpoken, name)}
          disabled={last || actions.busy}
          onClick={() => actions.onShift(target, false)}
        >
          {t.crm.pipeline.stagesPage.down}
        </Button>
      </div>
      <div className="flex gap-2">
        <Button
          variant="ghost"
          size="sm"
          aria-label={spoken(t.crm.pipeline.stagesPage.renameSpoken, name)}
          onClick={() => actions.onRename(target)}
        >
          {t.crm.pipeline.stagesPage.rename}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          aria-label={spoken(t.crm.pipeline.stagesPage.archiveSpoken, name)}
          onClick={() => actions.onArchive(target)}
        >
          {t.crm.pipeline.stagesPage.archive}
        </Button>
      </div>
    </div>
  );
}
