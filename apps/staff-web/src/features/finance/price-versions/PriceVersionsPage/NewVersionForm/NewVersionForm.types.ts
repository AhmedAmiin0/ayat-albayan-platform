import type { FormMessages } from '@ab/client-core';
import type { PriceListVersion } from '@ab/shared';

export interface NewVersionFormProps {
  /** The current version: its prices are the draft's starting point. */
  source: PriceListVersion;
  onCancel: () => void;
  onPublished: (version: PriceListVersion) => void;
}

/** The kit TextField props of one price field. */
export interface PriceInputProps {
  label: string;
  dir: 'ltr';
  inputMode: 'numeric';
  required: true;
  messages: FormMessages;
}
