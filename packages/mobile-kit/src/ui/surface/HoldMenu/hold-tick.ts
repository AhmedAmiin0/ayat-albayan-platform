/**
 * A selection tick as the menu opens. Loaded lazily and silent when the binary lacks the module
 * (an APK older than it) or the phone has no vibrator.
 */
export function holdTick(): void {
  void import('expo-haptics').then((h) => h.selectionAsync()).catch(() => undefined);
}
