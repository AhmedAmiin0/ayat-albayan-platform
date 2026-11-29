export interface TimeOffListProps {
  teacherId: string;
}

/** The time off waiting for a yes, with its span as shown in the row. */
export interface PendingDelete {
  id: string;
  span: string;
}
