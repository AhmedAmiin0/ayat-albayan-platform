/** What the responsive walk seeds once per width: a student, a join link, a chat, a staff file. */
export interface ResponsiveScene {
  studentId: string;
  /** The student's join-link path (/s/…), made through the admin's «create link» button. */
  studentLink: string;
  guardian: string;
  /** Somebody with neither a teacher nor a login (docs/81-hr.md §6). */
  staffId: string;
}
