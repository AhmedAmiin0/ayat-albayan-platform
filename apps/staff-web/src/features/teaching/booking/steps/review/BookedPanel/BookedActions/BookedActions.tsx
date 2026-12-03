import { Link } from '@tanstack/react-router';
import { Button, buttonVariants, t } from '@ab/web-kit';
import { InvoiceButton } from '@/features/teaching/booking/invoice/InvoiceDialog';
import { BackToChat } from '@/features/teaching/booking/steps/review/BookedPanel/BackToChat';
import type { BookedActionsProps } from './BookedActions.types';

export function BookedActions({ state: s, teacherId, chatPhone }: BookedActionsProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {s.offer && (
        <Button type="button" onClick={s.openSubscribe}>
          {t.inbox.subscription.make}
        </Button>
      )}
      {s.sales ? (
        <Link to="/sales/students" search={{ view: 'mine' }} className={buttonVariants()}>
          {t.assistantPortal.register.openMyStudents}
        </Link>
      ) : (
        <Link
          to="/admin/schedule"
          search={{ week: s.week, teachers: [teacherId] }}
          className={buttonVariants({ variant: s.offer ? 'secondary' : 'primary' })}
        >
          {t.booking.openSchedule}
        </Link>
      )}
      {s.invoice && <InvoiceButton invoice={s.invoice} />}
      {s.canRecord && (
        <Button type="button" variant="secondary" onClick={s.openPay}>
          {t.finance.recordFromInvoice}
        </Button>
      )}
      <BackToChat backToChat={s.backToChat} chatPhone={chatPhone} sales={s.sales} />
    </div>
  );
}
