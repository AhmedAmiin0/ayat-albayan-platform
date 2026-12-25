import type {
  DayEntry,
  WeekAgendaProps,
} from '@/features/teaching/schedule/grid/WeekAgenda/WeekAgenda.types';

export interface AgendaEntryProps extends DayEntry {
  named: boolean;
  onOpen: WeekAgendaProps['onOpen'];
}
