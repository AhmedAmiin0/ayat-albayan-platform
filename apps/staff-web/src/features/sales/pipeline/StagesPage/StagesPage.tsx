import { Button, Cartouche, EmptyState, FormAlert, PageHead, QueryState, t } from '@ab/web-kit';
import { ArchiveDialog } from './ArchiveDialog';
import { NameDialog } from './NameDialog';
import { PipelineBlock } from './PipelineBlock';
import { useStagesPage } from './use-stages-page';

/**
 * Pipelines and stages (pipeline.manage, web only): one list, ordered with up and down buttons;
 * archiving hides a row and keeps its data. Nothing above the list but the page head.
 */
export function StagesPage() {
  const v = useStagesPage();
  if (!v.shown) return <FormAlert>{t.common.notFound}</FormAlert>;
  return (
    <>
      <PageHead>
        <div className="grid min-w-0 gap-1">
          <Cartouche>{t.crm.pipeline.stagesPage.title}</Cartouche>
          <p className="text-sm text-ink-3">{t.crm.pipeline.stagesPage.subtitle}</p>
        </div>
        <Button className="ms-auto" onClick={v.newPipeline}>
          {t.crm.pipeline.stagesPage.newPipeline}
        </Button>
      </PageHead>
      {v.error !== null && <FormAlert className="mb-3">{v.error}</FormAlert>}
      <QueryState query={v.view} rows={6} errorText={t.crm.pipeline.stagesPage.failed}>
        {(view) =>
          view.pipelines.length === 0 ? (
            <EmptyState title={t.crm.pipeline.stagesPage.empty} />
          ) : (
            <ul aria-label={t.crm.pipeline.stagesPage.title} className="grid gap-3">
              {view.pipelines.map((p, i) => (
                <PipelineBlock
                  key={p.id}
                  pipeline={p}
                  first={i === 0}
                  last={i === view.pipelines.length - 1}
                  actions={v.actions}
                />
              ))}
            </ul>
          )
        }
      </QueryState>
      {v.editing !== null && (
        <NameDialog
          edit={v.editing}
          onSaved={() => v.savedEditing(v.editingN)}
          onFailed={(text) => v.failedEditing(v.editingN, text)}
          onClose={v.closeEditing}
        />
      )}
      {v.archiving !== null && (
        <ArchiveDialog
          target={v.archiving}
          busy={v.archiveBusy}
          error={v.archiveError}
          onConfirm={v.confirmArchive}
          onClose={v.closeArchiving}
        />
      )}
    </>
  );
}
