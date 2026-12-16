import type { MetaAppView } from '@ab/shared';

export interface MetaAppsListProps {
  canManage: boolean;
  onEdit: (app: MetaAppView) => void;
}
