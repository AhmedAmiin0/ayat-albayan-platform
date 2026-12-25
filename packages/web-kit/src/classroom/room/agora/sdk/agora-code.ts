import { z } from 'zod';

const coded = z.object({ code: z.string() });

/** The `code` of the SDK's own error (PERMISSION_DENIED, TIMEOUT…); '' for any other error. */
export const agoraCodeOf = (error: unknown): string => coded.safeParse(error).data?.code ?? '';

/** The browser's names, which mediaErrorText words; the SDK keeps only its own code. */
const DEVICE_NAMES: ReadonlyMap<string, string> = new Map([
  ['PERMISSION_DENIED', 'NotAllowedError'],
  ['DEVICE_NOT_FOUND', 'NotFoundError'],
  ['MEDIA_OPTION_INVALID', 'OverconstrainedError'],
  ['CONSTRAINT_NOT_SATISFIED', 'OverconstrainedError'],
  ['NOT_READABLE', 'NotReadableError'],
]);

/** An error of the mic or camera under the name the browser gave it. */
export function namedDeviceError(error: unknown): unknown {
  const name = DEVICE_NAMES.get(agoraCodeOf(error));
  return name === undefined ? error : Object.assign(new Error(name, { cause: error }), { name });
}

/** The chosen device is not there any more. */
export const isDeviceGone = (error: unknown): boolean =>
  ['NotFoundError', 'OverconstrainedError'].includes(DEVICE_NAMES.get(agoraCodeOf(error)) ?? '');
