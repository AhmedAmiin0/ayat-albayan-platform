import type { MetaAppView } from '@ab/shared';

export interface MetaAppFormProps {
  /** null adds a new app. */
  app: MetaAppView | null;
  onClose: () => void;
  /** A new app stays open on itself so its secrets can be saved next. */
  onCreated: (app: MetaAppView) => void;
}
