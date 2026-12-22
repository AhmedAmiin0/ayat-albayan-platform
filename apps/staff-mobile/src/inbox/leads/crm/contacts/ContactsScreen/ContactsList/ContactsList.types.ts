import type { CrmContactRow, CrmTag } from '@ab/shared';
import type { Paged } from '@ab/mobile-kit';

export interface ContactsListProps {
  paged: Paged<CrmContactRow>;
  tags: ReadonlyMap<string, CrmTag>;
  serverNow: string | null;
  selecting: boolean;
  picked: readonly CrmContactRow[];
  isPicked: (row: CrmContactRow) => boolean;
  onOpen: (row: CrmContactRow) => void;
  onToggle: (row: CrmContactRow) => void;
}
