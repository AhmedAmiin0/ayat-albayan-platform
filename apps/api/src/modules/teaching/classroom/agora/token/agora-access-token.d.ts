/**
 * The part of agora-token its own index.d.ts leaves out: a token whose privileges are added one by
 * one. The builders it does export always write all four, and to Agora a privilege of 0 seconds
 * never ends, so none of them can leave one out (a guardian's data).
 */
declare module 'agora-token/src/AccessToken2' {
  interface RtcService {
    add_privilege(privilege: number, seconds: number): void;
  }

  export const ServiceRtc: {
    new (room: string, uid: number): RtcService;
    readonly kPrivilegeJoinChannel: number;
    readonly kPrivilegePublishAudioStream: number;
    readonly kPrivilegePublishVideoStream: number;
    readonly kPrivilegePublishDataStream: number;
  };

  interface Token007 {
    add_service(service: RtcService): void;
    build(): string;
  }

  /** `issuedAt` in Unix seconds; `seconds` is the token's life from then. */
  export const AccessToken2: new (
    appId: string,
    appCertificate: string,
    issuedAt: number,
    seconds: number,
  ) => Token007;
}
