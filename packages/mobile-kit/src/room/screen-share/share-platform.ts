import { Platform } from 'react-native';

/** Android shares through LiveKit's media-projection service; iOS needs a broadcast extension. */
export const sharesScreenHere = (): boolean => Platform.OS === 'android';
