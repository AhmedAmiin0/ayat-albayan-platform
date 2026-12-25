export interface AgoraJoined {
  uid: number;
  room: string;
  joined_at: string | null;
}

export interface AgoraLeft {
  uid: number;
  left_at: string;
}
