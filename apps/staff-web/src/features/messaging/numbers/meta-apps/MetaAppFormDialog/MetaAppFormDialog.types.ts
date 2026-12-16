import type { MetaAppView } from '@ab/shared';

export interface MetaAppFormDialogProps {
  /** The app to edit; none adds a new one. */
  view?: MetaAppView;
  onClose: () => void;
}

/** The fields as typed: an empty business id is sent as null. */
export interface MetaAppValues {
  label: string;
  business_id: string;
  app_id: string;
  api_version: string;
  enabled: boolean;
}
