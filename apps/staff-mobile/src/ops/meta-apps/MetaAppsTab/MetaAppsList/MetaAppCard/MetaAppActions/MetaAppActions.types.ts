import type { MetaAppView } from '@ab/shared';

export interface MetaAppActionsProps {
  app: MetaAppView;
  onEdit: (app: MetaAppView) => void;
}
