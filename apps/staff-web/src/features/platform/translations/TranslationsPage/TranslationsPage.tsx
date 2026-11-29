import { DataTable } from '@/components/data-table/DataTable';
import { Cartouche, PageHead, Pager, QueryState, t } from '@ab/web-kit';
import { TranslationEditor } from '@/features/platform/translations/TranslationEditor';
import { translationColumns } from '@/features/platform/translations/translationColumns';
import { TranslationFilters } from './TranslationFilters';
import type { TranslationsPageProps } from './TranslationsPage.types';
import { useTranslationsPage } from './use-translations-page';

/** Every interface text in both languages; edits apply on the next page load. */
export function TranslationsPage(props: TranslationsPageProps) {
  const p = useTranslationsPage(props);
  return (
    <>
      <PageHead>
        <Cartouche>{t.translations.title}</Cartouche>
        {p.total !== undefined && (
          <span className="text-sm text-ink-3 tabular-nums">
            {t.translations.count.replace('{n}', String(p.total))}
          </span>
        )}
      </PageHead>
      <p className="mb-1 text-sm text-ink-2">{t.translations.intro}</p>
      <p className="mb-4 text-sm text-ink-3">{t.translations.applyNote}</p>
      <TranslationFilters {...p.filters} />
      {p.notice && (
        <p role="status" className="mb-3 text-sm text-ok">
          {p.notice}
        </p>
      )}
      <QueryState query={p.keys} errorText={t.common.error}>
        {(data) => (
          <>
            <DataTable
              fill
              stacked
              columns={translationColumns}
              data={data.items}
              getRowId={(r) => r.key}
              onRowClick={p.setEditing}
              emptyText={t.translations.empty}
            />
            <Pager page={p.page} total={data.total} pageSize={data.pageSize} onPage={p.onPage} />
          </>
        )}
      </QueryState>
      {p.editing && (
        <TranslationEditor
          row={p.editing}
          onClose={() => p.setEditing(null)}
          onDone={p.setNotice}
        />
      )}
    </>
  );
}
