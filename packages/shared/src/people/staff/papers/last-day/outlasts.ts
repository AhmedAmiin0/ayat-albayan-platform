/** One without a last day may be another thing of its kind: an id for life renews no passport. */
export const outlasts = (other: string | null, day: string | null): boolean =>
  day !== null && other !== null && other > day;
