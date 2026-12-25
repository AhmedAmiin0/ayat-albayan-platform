/** What the checks read of a scheme; the schema they belong to infers the full type. */
export interface CheckedScheme {
  parts: readonly { key: string; by: 'taps' | 'teacher'; out_of: number }[];
  kinds: readonly { key: string; part: string; sign: string; line: string }[];
  lose_after: { kind: string } | null;
}

export interface SchemeCheck {
  path: string;
  message: string;
  broken: (scheme: CheckedScheme) => boolean;
}
