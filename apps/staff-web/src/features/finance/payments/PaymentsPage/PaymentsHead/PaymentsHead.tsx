import { Button, Cartouche, HeadActions, Icon, PageHead, t } from '@ab/web-kit';
import type { PaymentsHeadProps } from './PaymentsHead.types';

export function PaymentsHead({ onRecord, onCsv, csvPending }: PaymentsHeadProps) {
  return (
    <PageHead>
      <Cartouche>{t.payments.title}</Cartouche>
      <HeadActions
        primary={
          <Button onClick={onRecord}>
            <Icon name="plus" />
            {t.payments.record}
          </Button>
        }
        more={
          <Button type="button" variant="secondary" disabled={csvPending} onClick={onCsv}>
            {t.payouts.exportCsv}
          </Button>
        }
      />
    </PageHead>
  );
}
