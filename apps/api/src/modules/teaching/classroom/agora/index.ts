// AgoraModule is not here on purpose: it imports ClassroomSharedModule, which reads this file, so
// the classroom module takes it from './agora/agora.module'.
export type { AgoraEnv } from '@/config/env/env.agora';
export {
  AGORA_CONFIG,
  type AgoraConfig,
  agoraConfigOf,
  type AgoraConfigSource,
} from './agora.config';
export { AGORA_PROVIDERS } from './agora.providers';
export { AGORA_HTTP, AgoraApi, AgoraError } from './rest';
export { AgoraSeats, type Seat, type SeatRequest, type SeatTaken } from './seats';
export { type SeatProof, verifyPass } from './token';
export { type AgoraMonth, AgoraUsage } from './usage';
