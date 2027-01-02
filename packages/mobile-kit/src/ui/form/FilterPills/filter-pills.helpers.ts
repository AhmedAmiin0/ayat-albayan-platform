/** What a following row scrolls to: none while nothing is chosen or the row does not follow. */
export const followedValue = <V extends string>(follow: boolean | undefined, value: V | null) =>
  follow ? (value ?? undefined) : undefined;
