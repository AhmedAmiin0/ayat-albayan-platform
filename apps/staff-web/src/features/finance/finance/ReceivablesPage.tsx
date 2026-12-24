import { useMutation, useQuery } from '@tanstack/react-query';
import { Cartouche, QueryState, FormAlert, PageHead, t } from '@ab/web-kit';
import { CsvButton, downloadCsv } from '@/features/reporting/exports';
import { receivablesQuery } from './api';
import { ReceivablesBody } from './ReceivablesBody';

export function ReceivablesPage() {
  const q = useQuery(receivablesQuery);
  const csv = useMutation({ mutationFn: () => downloadCsv({ kind: 'receivables' }) });
  return (
    <>
      <PageHead>
        <Cartouche>{t.finance.receivablesTitle}</Cartouche>
        <div className="ms-auto">
          <CsvButton
            label={t.payouts.exportCsv}
            disabled={csv.isPending}
            onClick={() => csv.mutate()}
          />
        </div>
      </PageHead>
      {csv.isError && <FormAlert>{t.common.error}</FormAlert>}
      <QueryState query={q}>
        {(view) => <ReceivablesBody view={view} />}
      </QueryState>
    </>
  );
}
