export interface AgoraJoined {
  uid: number;
  room: string;
  joined_at: string | null;
}

export interface AgoraLeft {
  uid: number;
  room: string;
  /** How long they had been inside. */
  seconds: number;
  left_at: string;
}
