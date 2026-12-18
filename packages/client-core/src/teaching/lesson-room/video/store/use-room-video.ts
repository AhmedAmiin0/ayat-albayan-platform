import { useStore } from 'zustand';
import type { VideoMessage } from '@ab/shared/video';
import { mayApplyVideo, mayControl } from '../model';
import type { RoomVideoView, VideoStore } from './video-store.types';

const ANY_LINK: VideoMessage = { t: 'open', s: { k: 'yt', id: 'aaaaaaaaaaa' }, pos: 0 };

/**
 * The room's video for one view: the source and the playing anchor, what this viewer may do, and
 * the actions. Each field is a primitive or a stable reference: a view re-renders on change only.
 */
export function useRoomVideo(video: VideoStore): RoomVideoView {
  const { state, me } = video;
  const source = useStore(state, (s) => s.source);
  const playing = useStore(state, (s) => s.on);
  const pos = useStore(state, (s) => s.pos);
  const at = useStore(state, (s) => s.at);
  const studentPerm = useStore(state, (s) => s.studentPerm);
  const canControl = useStore(state, (s) => mayControl(me, s));
  const canOpen = useStore(state, (s) => mayApplyVideo({ msg: ANY_LINK, from: me }, s));
  return {
    source,
    playing,
    pos,
    at,
    studentPerm,
    canControl,
    canOpen,
    open: video.open,
    play: video.play,
    pause: video.pause,
    seek: video.seek,
    stop: video.stop,
    setStudentPerm: video.setStudentPerm,
  };
}
