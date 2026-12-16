import type { MetaAppSecretName, MetaAppView } from '@ab/shared';

export interface MetaAppSecretRowProps {
  view: MetaAppView;
  name: MetaAppSecretName;
  /** numbers.manage: without it only the chip shows. */
  manage: boolean;
}
