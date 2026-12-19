export interface RingStudent {
  id: string;
  name: string;
}

export interface StaffRingsProps {
  /** The lesson's join window is open: outside it, nothing is read or shown. */
  open: boolean;
  lessonId: string;
  students: readonly RingStudent[];
}
