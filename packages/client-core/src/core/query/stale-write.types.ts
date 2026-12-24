/** A write as useMutation options, naming the reads it makes stale; the app invalidates them. */
export interface StaleWrite<I, O> {
  mutationFn: (input: I) => Promise<O>;
  staleKeys: () => (readonly unknown[])[];
}

/** One read as useQuery options with its own staleTime. */
export type Timed<T> = T & { staleTime: number };

/** One read a mobile app never writes to its disk cache (mobile-kit's shouldDehydrateQuery). */
export type Unsaved<T> = T & { meta: { noPersist: true } };
