import type { AgoraPerson, AgoraScreenKind, JoinRole } from '@ab/schedule';

/** The video a person shows: '' = none. It changes with the track: the page attaches it again. */
export type VideoRev = string;

/** This page's own seat. */
export interface OwnView {
  identity: string;
  role: JoinRole;
  /** The directory's entry; not there until the api answered. */
  person: AgoraPerson | undefined;
  speaking: boolean;
  micOn: boolean;
  camera: VideoRev;
  share: { kind: AgoraScreenKind; video: VideoRev } | null;
}

/** Another person in the channel. */
export interface OtherView {
  /** Null when the api has not named them in time. */
  person: AgoraPerson | null;
  /** Theirs, or one made of the uid while they have no name. */
  identity: string;
  speaking: boolean;
  micOn: boolean;
  camera: VideoRev;
  /** What their second client shows. */
  screen: VideoRev;
}

export interface SnapshotInput {
  me: OwnView;
  others: readonly OtherView[];
  canPlayAudio: boolean;
}
