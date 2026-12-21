/**
 * The academy switches a lesson follows when its teacher has no meeting_mode; named as the
 * settings keys so a settings slice passes as is.
 */
export interface AcademyMeetingSwitches {
  /** Every lesson but a trial. */
  meeting_link_auto: boolean;
  /** A trial lesson: its schedule rule's package is 'trial'. */
  trial_lessons_platform: boolean;
}
