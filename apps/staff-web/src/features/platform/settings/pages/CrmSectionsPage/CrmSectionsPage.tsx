import { FormAlert, QueryState, t } from '@ab/web-kit';
import { ModuleHead } from '@/features/platform/settings/pages/ModuleHead';
import { CrmSectionsTable } from './CrmSectionsTable';
import { SectionsBanner } from './SectionsBanner';
import { useCrmSectionsPage } from './use-crm-sections-page';

/** docs/77 §5, CrmSections board: one switch per CRM section; off never deletes data. */
export function CrmSectionsPage() {
  const page = useCrmSectionsPage();
  return (
    <>
      <ModuleHead title={t.crmSections.title} />
      <div className="grid gap-3.5">
        <p className="text-sm text-ink-2">{t.crmSections.lead}</p>
        <QueryState query={page.view} rows={10} errorText={t.crmSections.loadError}>
          {(view) => (
            <>
              <SectionsBanner view={view} />
              {page.error ? <FormAlert>{page.error}</FormAlert> : null}
              <CrmSectionsTable view={view} actions={page.actions} />
            </>
          )}
        </QueryState>
      </div>
    </>
  );
}
