import { CreateSubscriptionDialog } from '@/features/finance/subscriptions';
import { SearchFromProfile } from '@/features/messaging/inbox/search';
import { railThread, cn, Toast, t } from '@ab/web-kit';
import type { SubscribePanelProps } from './SubscribePanel.types';
import { StudentItem } from './StudentItem';
import { useSubscribePanel } from './use-subscribe-panel';

/** A family with several children gets one subscribe button per child (R-SUB-01). */
export function SubscribePanel(props: SubscribePanelProps) {
  const s = useSubscribePanel(props);

  return (
    <aside
      aria-label={t.inbox.subscription.title}
      className={cn('grid content-start gap-3', railThread)}
    >
      <SearchFromProfile />
      <h3 className="text-sm font-semibold">{t.inbox.subscription.title}</h3>
      {s.empty && <p className="text-sm text-ink-3">{t.subscriptions.emptyList}</p>}
      <ul className="grid gap-4">
        {s.students.map((student) => (
          <StudentItem key={student.id} student={student} onPick={s.setPicked} />
        ))}
      </ul>
      {s.picked && (
        <CreateSubscriptionDialog student={s.picked} onClose={s.close} onSaved={s.onSaved} />
      )}
      {s.toast && <Toast message={s.toast} onDismiss={s.dismissToast} />}
    </aside>
  );
}
