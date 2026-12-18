/**
 * A reinstall can mint a new token; the dead one stays until Expo reports it DeviceNotRegistered,
 * on a push ticket (expoDeliver) or a receipt (PushReceiptsJob), which mark its session binding
 * (no push to it; it stays on the profile). Keep the newest few.
 */
export const MAX_PUSH_TOKENS = 10;

/** Appends `token` once (dedupe), oldest dropped past the cap. Same array back when present. */
export function withPushToken(tokens: string[], token: string): string[] {
  if (tokens.includes(token)) return tokens;
  return [...tokens, token].slice(-MAX_PUSH_TOKENS);
}

export function withoutPushToken(tokens: string[], token: string): string[] {
  return tokens.includes(token) ? tokens.filter((t) => t !== token) : tokens;
}
