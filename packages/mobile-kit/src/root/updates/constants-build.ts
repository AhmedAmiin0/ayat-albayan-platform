import Constants from 'expo-constants';

/** The binary's version and build number; the build number is empty when the config has none. */
export function binaryBuild(): { version: string | undefined; buildNumber: string | undefined } {
  const code = Constants.expoConfig?.android?.versionCode;
  return { version: Constants.expoConfig?.version, buildNumber: code?.toString() };
}
