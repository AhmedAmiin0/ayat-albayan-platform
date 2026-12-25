import { z } from 'zod';
import type { SettingDef } from '../../defs';

/**
 * auto: LiveKit Cloud up to classroom_cloud_hours, then the academy's own server. agora: Agora up
 * to classroom_agora_hours for a client that runs it, else as auto (docs/82 §1).
 */
export const CLASSROOM_SERVER_MODES = ['auto', 'cloud', 'local', 'agora'] as const;
export const classroomServerModeSchema = z.enum(CLASSROOM_SERVER_MODES);

/** Online lessons: the join window, internal meetings and the per-lesson link. */
export const CLASSROOM_SETTINGS = {
  /** The room opens this many minutes before the lesson starts … */
  join_opens_before_min: {
    module: 'classroom', group: 'classroom', reachesFamilies: true,
    type: 'int', default: 15, min: 0, max: 180, public: true,
    labelKey: 'settings.joinOpensBeforeMin', hintKey: 'settings.hints.joinOpensBeforeMin',
  },
  /** … and closes this many minutes after it ends (guest links expire then too). */
  join_closes_after_min: {
    module: 'classroom', group: 'classroom', reachesFamilies: true,
    type: 'int', default: 120, min: 0, max: 720, public: true,
    labelKey: 'settings.joinClosesAfterMin', hintKey: 'settings.hints.joinClosesAfterMin',
  },
  /**
   * «End for everyone» opens this many minutes before the lesson ends (teacher and admin alike):
   * an end earlier than that is refused, so a mistaken tap cannot drop the family out.
   */
  end_for_all_before_min: {
    module: 'classroom', group: 'classroom',
    type: 'int', default: 10, min: 0, max: 180,
    labelKey: 'settings.endForAllBeforeMin', hintKey: 'settings.hints.endForAllBeforeMin',
  },
  /** Title when none is typed; a guest's join page shows it. */
  default_meeting_title: {
    module: 'classroom', group: 'classroom', reachesFamilies: true,
    type: 'string', default: 'اجتماع', minLength: 1, maxLength: 60,
    labelKey: 'settings.defaultMeetingTitle', hintKey: 'settings.hints.defaultMeetingTitle',
  },
  /**
   * MeetingMaxDurationJob closes a meeting or lesson room open longer than this, except a lesson
   * room its teacher and a student are still in, kept until join_closes_after_min after the end.
   * 0 = the job is off. No message to anyone.
   */
  meeting_max_minutes: {
    module: 'classroom', group: 'classroom',
    type: 'int', default: 120, min: 0, max: 1440,
    labelKey: 'settings.meetingMaxMinutes', hintKey: 'settings.hints.meetingMaxMinutes',
  },
  /**
   * Where a new room opens (docs/80, docs/82). A room with people in it never moves, except from
   * Agora to LiveKit when someone joins from the phone app, which cannot run Agora.
   */
  classroom_server: {
    module: 'classroom', group: 'classroom', confirm: 'simple',
    type: 'enum', default: 'auto', options: CLASSROOM_SERVER_MODES,
    labelKey: 'settings.classroomServer', hintKey: 'settings.hints.classroomServer',
  },
  /** auto only: participant hours on LiveKit Cloud per UTC month; its free plan ends at 83. */
  classroom_cloud_hours: {
    module: 'classroom', group: 'classroom',
    type: 'int', default: 82, min: 0, max: 10_000,
    labelKey: 'settings.classroomCloudHours', hintKey: 'settings.hints.classroomCloudHours',
  },
  /**
   * agora only: participant hours per UTC month; with cameras its free plan ends at 41, and
   * sooner when screens are shared (docs/82 §7).
   */
  classroom_agora_hours: {
    module: 'classroom', group: 'classroom',
    type: 'int', default: 40, min: 0, max: 10_000,
    labelKey: 'settings.classroomAgoraHours', hintKey: 'settings.hints.classroomAgoraHours',
  },
  /**
   * ON: messages carry our classroom link per lesson (family: lesson_join_link, teacher:
   * /classroom/<id>), chosen when the message is queued; lessons.meeting_link is never changed.
   * OFF (migration 330 seeds it): the teacher's fixed link, as before. Public: the apps hide the fixed link.
   */
  meeting_link_auto: {
    module: 'classroom', group: 'classroom', confirm: 'simple', reachesFamilies: true,
    type: 'bool', default: false, public: true,
    labelKey: 'settings.meetingLinkAuto', hintKey: 'settings.hints.meetingLinkAuto',
  },
  /**
   * ON (default): the mobile app opens platform lessons and internal meetings in its own
   * LiveKit room (docs/35); OFF: the browser, as before. An APK without the native module
   * always opens the browser.
   */
  meetings_in_app: {
    module: 'classroom', group: 'classroom',
    type: 'bool', default: true, public: true,
    labelKey: 'settings.meetingsInApp', hintKey: 'settings.hints.meetingsInApp',
  },
  /**
   * ON: the teacher may share a Quran page in our LiveKit room (docs/73); OFF hides the share
   * button everywhere. Off until a teacher proofreads sample pages.
   */
  classroom_mushaf_enabled: {
    module: 'classroom', group: 'classroom', confirm: 'simple', reachesFamilies: true,
    type: 'bool', default: false, public: true,
    labelKey: 'settings.classroomMushafEnabled', hintKey: 'settings.hints.classroomMushafEnabled',
  },
  /** ON: the teacher opens lesson books in our LiveKit room (docs/74); OFF hides them. */
  classroom_books_enabled: {
    module: 'classroom', group: 'classroom', confirm: 'simple', reachesFamilies: true,
    type: 'bool', default: false, public: true,
    labelKey: 'settings.classroomBooksEnabled', hintKey: 'settings.hints.classroomBooksEnabled',
  },
  /** The largest book PDF; the ceiling is what the PDF sandbox holds (BOOK_MAX_MB_CEILING). */
  books_max_mb: {
    module: 'classroom', group: 'uploads',
    type: 'int', default: 50, min: 1, max: 50, public: true,
    labelKey: 'settings.booksMaxMb', hintKey: 'settings.hints.booksMaxMb',
  },
  books_max_pages: {
    module: 'classroom', group: 'uploads',
    type: 'int', default: 400, min: 1, max: 2000,
    labelKey: 'settings.booksMaxPages', hintKey: 'settings.hints.booksMaxPages',
  },
  /**
   * ON: a teacher may play a video by link for the whole room (docs/78 Part 2); OFF hides the
   * video entry everywhere. Off until a staged lesson passes.
   */
  classroom_video_enabled: {
    module: 'classroom', group: 'classroom', confirm: 'simple', reachesFamilies: true,
    type: 'bool', default: false, public: true,
    labelKey: 'settings.classroomVideoEnabled', hintKey: 'settings.hints.classroomVideoEnabled',
  },
  /**
   * ON: the staff and family Android apps offer the screen share in the lesson room (docs/78
   * Part 3); OFF hides it on phones. Off until a staged lesson on two Android phones passes.
   * Listed with the app builds: it needs the store build that carries the screen share.
   */
  classroom_phone_share_enabled: {
    module: 'classroom', group: 'system', confirm: 'simple', reachesFamilies: true,
    type: 'bool', default: false, public: true,
    labelKey: 'settings.classroomPhoneShareEnabled',
    hintKey: 'settings.hints.classroomPhoneShareEnabled',
  },
  /**
   * ON: the phone apps draw the shared whiteboard themselves and may write on it (docs/78
   * Part 4); OFF: phones show the board as the web's board video. Never saved.
   */
  classroom_phone_board_enabled: {
    module: 'classroom', group: 'classroom', confirm: 'simple', reachesFamilies: true,
    type: 'bool', default: false, public: true,
    labelKey: 'settings.classroomPhoneBoardEnabled',
    hintKey: 'settings.hints.classroomPhoneBoardEnabled',
  },
} as const satisfies Record<string, SettingDef>;
