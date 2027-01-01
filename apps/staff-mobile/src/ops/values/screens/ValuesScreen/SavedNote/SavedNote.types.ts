export interface SavedNotice {
  text: string;
  /** Girls whom a man still teaches wait on the students' page: the note leads to them. */
  leadsToGirls: boolean;
}

export interface SavedNoteProps {
  notice: SavedNotice | null;
}
