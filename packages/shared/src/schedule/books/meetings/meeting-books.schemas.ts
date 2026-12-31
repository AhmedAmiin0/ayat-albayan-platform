import { z } from 'zod';
import { lessonRoomBookListSchema } from '../books.schemas';

/** What whoever leads the meeting may open now, and whether an upload of theirs shows here. */
export const meetingRoomBookListSchema = lessonRoomBookListSchema.extend({
  can_upload: z.boolean(),
  /** That upload joins the academy's library: own_pending then names this admin's library ones. */
  uploads_to_library: z.boolean(),
});
export type MeetingRoomBookList = z.infer<typeof meetingRoomBookListSchema>;
