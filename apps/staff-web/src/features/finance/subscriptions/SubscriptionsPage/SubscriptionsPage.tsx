import { Button, Cartouche, Icon, PageHead, t } from '@ab/web-kit';
import { OpenTasks } from '@/features/finance/subscriptions/balance/OpenTasks';
import { SubscriptionDialogs } from './SubscriptionDialogs';
import { SubscriptionsList } from './SubscriptionsList';
import type { SubscriptionsPageProps } from './SubscriptionsPage.types';
import { useSubscriptionsPage } from './use-subscriptions-page';

/** /admin/subscriptions (R-SUB-01/02): packages by status, sort, filters, new, pay, tasks. */
export function SubscriptionsPage(props: SubscriptionsPageProps) {
  const page = useSubscriptionsPage(props);
  return (
    <>
      <PageHead>
        <Cartouche>{t.subscriptions.title}</Cartouche>
        <div className="ms-auto">
          <Button onClick={() => page.dialogs.setCreating(true)}>
            <Icon name="plus" />
            {t.subscriptions.new}
          </Button>
        </div>
      </PageHead>
      <SubscriptionsList page={page} />
      <OpenTasks />
      <SubscriptionDialogs dialogs={page.dialogs} />
    </>
  );
}
