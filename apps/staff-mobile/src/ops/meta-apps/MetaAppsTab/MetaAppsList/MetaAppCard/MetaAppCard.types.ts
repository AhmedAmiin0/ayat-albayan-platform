import type { MetaAppView } from '@ab/shared';

export interface MetaAppCardProps {
  app: MetaAppView;
  canManage: boolean;
  onEdit: (app: MetaAppView) => void;
}
