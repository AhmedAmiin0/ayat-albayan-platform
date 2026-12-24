import { Button, Cartouche, FormAlert, HeadActions, Icon, PageHead, t } from '@ab/web-kit';
import { CsvButton } from '@/features/reporting/exports';
import type { PaymentsHeadProps } from './PaymentsHead.types';
import { usePaymentsHead } from './use-payments-head';

/** The title with «record» and the CSV, each only for who holds its right. */
export function PaymentsHead({ filters, onRecord }: PaymentsHeadProps) {
  const { canRecord, canExport, csv } = usePaymentsHead(filters);
  return (
    <>
      <PageHead>
        <Cartouche>{t.payments.title}</Cartouche>
        <HeadActions
          primary={
            canRecord && (
              <Button onClick={onRecord}>
                <Icon name="plus" />
                {t.payments.record}
              </Button>
            )
          }
          more={
            canExport && (
              <CsvButton
                label={t.payouts.exportCsv}
                disabled={csv.isPending}
                onClick={() => csv.mutate()}
              />
            )
          }
        />
      </PageHead>
      {csv.isError && <FormAlert>{t.common.error}</FormAlert>}
    </>
  );
}
