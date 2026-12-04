export interface RatingNotesProps {
  notApproved: boolean;
  templatesFailed: boolean;
  hint: boolean;
  sent: string | null;
  failed: string | null;
  sendError: string | null;
}
