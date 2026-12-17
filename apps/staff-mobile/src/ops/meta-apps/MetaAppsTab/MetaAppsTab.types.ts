import type { MetaAppView } from '@ab/shared';

/** The open form: null for a new app. */
export interface Editing {
  app: MetaAppView | null;
}

export interface TabForm {
  app: MetaAppView | null;
  key: string;
  title: string;
}
