// The student channel (docs/31 §2): the staff app's teacher and monitor screens and the family
// app's chat render the same screen; the thread alone mounts in a sheet (the lesson room).
export { ChannelScreen } from './ChannelScreen';
export { ChannelThread } from './ChannelThread';
export { ChannelSheetHeader } from './header/ChannelSheetHeader';
export { TEACHER_CHANNELS_KEY } from './channel-api';
export { openOutside } from './attach/open-outside';
export type {
  ChannelMediaPort,
  ChannelPickedFile,
  ChannelRecorder,
  ChannelVoicePlayer,
  ChannelVoiceStatus,
} from './media-port';
// The lesson around a chat (docs/72 Part 7): the bar under its header and its two rows.
export { ChannelLessonBar, type ChannelLessonBarProps } from './header/ChannelLessonBar';
export { LessonCallButton, type LessonCallButtonProps } from './header/LessonCallButton';
export { RunningLessonBanner, type RunningLessonBannerProps } from './header/RunningLessonBanner';
