/** The page's frame for one viewer; every field is a primitive. */
export interface MushafStatus {
  open: boolean;
  /** The page this viewer sees. */
  page: number;
  /** The leader's page (the «back to the teacher» target). */
  leaderPage: number;
  follow: boolean;
  studentPerm: boolean;
  /** This viewer turns pages alone. */
  browsing: boolean;
  /** This viewer leads (teacher or admin): marks, switches, page turns for all. */
  leads: boolean;
  /** This viewer may point and shade now (a leader always, a student while allowed). */
  canPoint: boolean;
}

/** One ayah end mark for one viewer. */
export interface MushafAyahView {
  shaded: boolean;
  canShade: boolean;
}
