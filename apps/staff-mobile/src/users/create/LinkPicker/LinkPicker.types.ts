import type { LinkCandidate, LinkKind } from '@ab/shared';

export interface LinkPickerProps {
  kind: LinkKind;
  value: LinkCandidate | null;
  onChange: (value: LinkCandidate | null) => void;
  error?: string | undefined;
  locked?: boolean;
}
