// The in-app lesson room (docs/35), mounted by both apps: the screen, the native LiveKit
// platform, the token handoff and the shared types. Each app
// injects its own join, host powers, chat sheet, browser page and back source.
export { RoomScreen, type RoomChat, type RoomScreenProps } from './screen/RoomScreen';
export { RoomNotice } from './screen/RoomNotice';
export { ROOM_CHAT_SCREEN, ROOM_SCREEN } from './screen/room-screen-options';
export type { BackSource, BeforeRemove } from './screen/use-leave-guard';
export { nativeRoomQuery, useNativeRoom } from './native/native-room-query';
export { liveKitNative } from './native/livekit-native';
export { credentialsOf, handOff, takeHandoff } from './model/join-handoff';
export { backToRunningRoom } from './model/running-room';
export type { MediaWish, RoomCredentials, RoomPlatform } from './model/room-types';
export type { MediaAnswer } from './model/mic';
export type { RoomHost } from './host/host-types';
export type { MushafRoomOptions } from './mushaf';
export type { BookRoomOptions } from './books';
export { classroomError, roomFailure } from './state/room-failure';
