/** This UTC month on Agora (agora_usage, migration 20261229000710). */
export interface AgoraMonth {
  /** Participant minutes, everyone inside now and each shared screen included. */
  used_minutes: number;
  /** Rooms opened on Agora but no notification ever came: the hours are not being counted. */
  unheard: boolean;
}
