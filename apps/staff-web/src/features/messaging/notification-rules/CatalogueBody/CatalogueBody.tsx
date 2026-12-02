import { Button, NuqtaGlyph, t } from '@ab/web-kit';
import { NumbersLine } from '@/features/messaging/notification-catalogue';
import { RulesTable } from '@/features/messaging/notification-rules/table/RulesTable';
import { Loading } from './Loading';
import type { BodyProps } from './CatalogueBody.types';

/** The catalogue's loading bars, its load error with a retry, or its numbers and rules. */
export function CatalogueBody({ list, tab, onTab }: BodyProps) {
  return (
    <>
      {list.isPending && <Loading />}
      {list.isError && (
        <div className="grid justify-items-start gap-2">
          <p role="alert" className="flex items-start gap-2 text-sm text-danger">
            <NuqtaGlyph shape="struck" className="mt-1" />
            <span>{t.notificationCatalogue.loadError}</span>
          </p>
          <Button size="sm" variant="secondary" onClick={() => void list.refetch()}>
            {t.notificationCatalogue.retry}
          </Button>
        </div>
      )}
      {list.data && (
        <>
          <NumbersLine lines={list.data.lines} />
          <RulesTable entries={list.data.entries} lines={list.data.lines} tab={tab} onTab={onTab} />
        </>
      )}
    </>
  );
}
