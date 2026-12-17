import type { PriceListVersion } from '@ab/shared';

export interface NewVersionFormProps {
  /** The current version: its prices are the form's start. */
  current: PriceListVersion;
  onPublished: (made: PriceListVersion) => void;
  onCancel: () => void;
}
