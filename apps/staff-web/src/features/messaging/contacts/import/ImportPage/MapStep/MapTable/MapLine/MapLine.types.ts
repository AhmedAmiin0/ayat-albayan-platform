import type {
  MapRow,
  MapTableProps,
} from '@/features/messaging/contacts/import/ImportPage/MapStep/MapTable/MapTable.types';

export interface MapLineProps {
  row: MapRow;
  targets: MapTableProps['targets'];
}
