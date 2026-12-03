import type { TemplateView } from '@ab/shared';
import { t } from '@ab/web-kit';
import { otherLine } from '@/features/messaging/templates/api';
import { CrmNameButton } from '@/features/messaging/templates/crm/CrmNameButton';
import { CrmStatusActions } from '@/features/messaging/templates/crm/CrmStatusActions';
import { StarterToggle } from '@/features/messaging/templates/StarterToggle';
import { Label, RowActions, templateName } from '@/features/messaging/templates/template-cells';
import { col } from './col';
import type { TemplateColumnsInput } from './template-columns.types';

function rowCells({ factsOf, crmStatus }: TemplateColumnsInput) {
  const isOn = (tpl: TemplateView, provider: string) => factsOf(tpl.line)?.provider === provider;
  return {
    crm: (tpl: TemplateView) =>
      isOn(tpl, 'crm') ? (
        <>
          <CrmStatusActions
            tpl={tpl}
            busy={crmStatus.busyKey === tpl.key}
            onSet={crmStatus.onSet}
          />
          <CrmNameButton tpl={tpl} onEdit={crmStatus.onEditName} />
        </>
      ) : undefined,
    // A meta line keeps its submit; its WABA name is edited beside it (docs/19 «CRM → Meta»).
    meta: (tpl: TemplateView) =>
      isOn(tpl, 'meta') ? <CrmNameButton tpl={tpl} onEdit={crmStatus.onEditName} /> : undefined,
  };
}

export function actionColumns(input: TemplateColumnsInput) {
  const { onSubmit, onMove, onEdit, onStarter, saving, factsOf } = input;
  const cells = rowCells(input);
  return col.columns([
    col.accessor('sales_starter', {
      header: () => t.templates.salesStarter,
      cell: (c) => (
        <span className="inline-flex items-center gap-2">
          <Label text={t.templates.salesStarter} />
          <StarterToggle
            name={templateName(c.row.original.key)}
            checked={c.getValue()}
            disabled={saving === c.row.original.key}
            onToggle={(on) => onStarter(c.row.original, on)}
          />
        </span>
      ),
      meta: { className: 'max-sm:order-6' },
    }),
    col.display({
      id: 'actions',
      header: () => t.templates.actions,
      cell: (c) => (
        <RowActions
          tpl={c.row.original}
          onSubmit={onSubmit}
          onMove={onMove}
          onEdit={onEdit}
          target={factsOf(otherLine(c.row.original.line))}
          crm={cells.crm(c.row.original)}
          name={cells.meta(c.row.original)}
        />
      ),
      meta: { className: 'max-sm:order-7', headClassName: 'w-px' },
    }),
  ]);
}
