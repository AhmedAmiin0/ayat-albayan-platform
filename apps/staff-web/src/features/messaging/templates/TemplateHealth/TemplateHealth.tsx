import { t } from '@ab/web-kit';
import { DataTable } from '@/components/data-table/DataTable';
import { NewTemplate } from '@/features/messaging/templates/create/NewTemplate';
import { TemplateLines } from '@/features/messaging/templates/lines/TemplateLines';
import { TemplateDialogs } from './TemplateDialogs';
import { useTemplateHealth } from './use-template-health';

/** R-MSG-01: each number syncs with its own WABA; submit and move need an explicit confirm. */
export function TemplateHealth({ headingId }: { headingId: string }) {
  const h = useTemplateHealth();
  return (
    <>
      <div className="mb-2 flex flex-wrap items-center gap-3">
        <h2 id={headingId} className="font-display text-h4 font-bold">
          {t.templates.title}
        </h2>
        <NewTemplate
          manage={h.manage}
          factsOf={h.lines.factsOf}
          onNotice={h.a.setNotice}
          onSubmit={h.a.setSubmitting}
        />
      </div>
      <p className="mb-1 max-w-[70ch] text-sm text-ink-2">{t.templates.intro}</p>
      <p className="mb-3 max-w-[70ch] text-sm text-ink-2">{t.templates.salesStarterIntro}</p>
      <TemplateLines lines={h.lines} onNotice={h.a.setNotice} />
      {h.needsAttention && (
        <p className="mb-3 border-s border-s-rule ps-3 text-xs font-semibold text-act">
          {t.templates.needsAttention}
        </p>
      )}
      {h.templates.isError && <p role="alert">{t.common.error}</p>}
      {h.templates.isPending ? (
        <p className="text-sm text-ink-3">{t.common.loading}</p>
      ) : (
        <DataTable
          columns={h.columns}
          data={h.rows}
          getRowId={(r) => r.key}
          stacked
          clientSort
          clientFilter
          emptyText={t.common.empty}
        />
      )}
      <TemplateDialogs h={h} />
    </>
  );
}
