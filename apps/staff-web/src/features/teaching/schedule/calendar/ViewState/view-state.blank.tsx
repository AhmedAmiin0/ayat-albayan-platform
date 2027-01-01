import type { ReactNode } from 'react';
import { FormAlert, ListSkeleton, t } from '@ab/web-kit';
import type { BlankKind } from './ViewState.types';

/** What each blank state draws; `error` is the caller's own error, if it has one. */
export const BLANK: Readonly<Record<BlankKind, (error: ReactNode) => ReactNode>> = {
  error: (error) => error ?? <FormAlert>{t.schedule.loadError}</FormAlert>,
  offline: () => <p className="text-sm text-ink-2">{t.scheduleViews.offlineEmpty}</p>,
  loading: () => <ListSkeleton />,
};
