import { Platform } from 'react-native';

/**
 * The first OS version whose @expo/ui field keeps every composer behaviour: SwiftUI reports the
 * caret (onSelectionChange) only from iOS 18, and an emoji goes in at the caret. Android keeps
 * React Native's field: Compose's BasicTextField takes no height cap, so it could not stop
 * growing at the tallest box and scroll there.
 */
const NATIVE_FROM: Readonly<Partial<Record<typeof Platform.OS, number>>> = { ios: 18 };

interface OsVersion {
  os: typeof Platform.OS;
  version: string | number | undefined;
}

const current = (): OsVersion => ({ os: Platform.OS, version: Platform.Version });

export function growingNativeOn({ os, version }: OsVersion = current()): boolean {
  const from = NATIVE_FROM[os] ?? Number.POSITIVE_INFINITY;
  return Number.parseInt(String(version), 10) >= from;
}
