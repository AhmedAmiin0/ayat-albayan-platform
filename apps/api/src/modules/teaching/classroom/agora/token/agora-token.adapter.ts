import { AccessToken2, ServiceRtc } from 'agora-token/src/AccessToken2';
import type { AgoraEnv } from '@/config/env/env.agora';
import { grantsFor, TOKEN_TTL_S } from '@/modules/teaching/classroom/livekit/livekit-token';
import type { AgoraTokenInput } from './agora-token.types';

type Keys = Pick<AgoraEnv, 'appId' | 'appCertificate'>;

const MIN_TTL_S = 300;
const S_MS = 1000;

const JOIN_WITH_MEDIA = [
  ServiceRtc.kPrivilegeJoinChannel,
  ServiceRtc.kPrivilegePublishAudioStream,
  ServiceRtc.kPrivilegePublishVideoStream,
];
const WITH_DATA = [...JOIN_WITH_MEDIA, ServiceRtc.kPrivilegePublishDataStream];

const lifeOf = (asked = TOKEN_TTL_S): number => Math.min(Math.max(asked, MIN_TTL_S), TOKEN_TTL_S);

/** Each privilege lives as long as the token: one that outlived it would keep the person inside. */
const minter =
  (privilegesOf: (input: AgoraTokenInput) => readonly number[]) =>
  (keys: Keys, input: AgoraTokenInput, now: Date): string => {
    const seconds = lifeOf(input.ttlSeconds);
    const service = new ServiceRtc(input.room, input.uid);
    privilegesOf(input).forEach((privilege) => service.add_privilege(privilege, seconds));
    const issuedAt = Math.floor(now.getTime() / S_MS);
    const token = new AccessToken2(keys.appId, keys.appCertificate, issuedAt, seconds);
    token.add_service(service);
    return token.build();
  };

/** The token of a person's own number: sound, picture, and data where the role may send it. */
export const mintSeatToken = minter(({ role, room }) =>
  grantsFor(role, room).canPublishData ? WITH_DATA : JOIN_WITH_MEDIA,
);

/** The token of a seat's second number, which only sends a screen or the board. */
export const mintScreenToken = minter(() => JOIN_WITH_MEDIA);
