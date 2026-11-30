import { useState } from 'react';
import type { CoursePauseTarget } from '@/features/teaching/course-pause';
import type { SubscriptionView } from '@/features/finance/subscriptions/api';
import type { PayingTarget } from './SubscriptionsPage.types';

/** The page's dialogs; a save closes every one of them and shows its message. */
export function usePageDialogs() {
  const [creating, setCreating] = useState(false);
  const [paying, setPaying] = useState<PayingTarget | null>(null);
  const [cancelling, setCancelling] = useState<SubscriptionView | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [course, setCourse] = useState<CoursePauseTarget>(null);
  const done = (message: string) => {
    setCreating(false);
    setPaying(null);
    setCancelling(null);
    setCourse(null);
    setToast(message);
  };
  return {
    creating,
    setCreating,
    paying,
    setPaying,
    cancelling,
    setCancelling,
    course,
    setCourse,
    toast,
    dismissToast: () => setToast(null),
    done,
    saved: (message: string) => () => done(message),
  };
}
