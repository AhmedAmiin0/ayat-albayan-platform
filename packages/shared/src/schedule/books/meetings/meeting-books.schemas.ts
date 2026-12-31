import { z } from 'zod';
import { lessonRoomBookListSchema } from '../books.schemas';

/** What whoever leads the meeting may open now, and whether an upload of theirs shows here. */
export const meetingRoomBookListSchema = lessonRoomBookListSchema.extend({
  can_upload: z.boolean(),
});
export type MeetingRoomBookList = z.infer<typeof meetingRoomBookListSchema>;
