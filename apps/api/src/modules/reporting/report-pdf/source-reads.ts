interface Read<T> {
  data: T | null;
  error: { message: string } | null;
}

/** The row of a read that must find one: a failed read or a missing row throws. */
export function must<T>(res: Read<T>, what: string): T {
  if (res.error) throw new Error(`${what} read failed: ${res.error.message}`);
  if (res.data === null) throw new Error(`${what} not found`);
  return res.data;
}

/** A row that may be missing (a lesson not completed yet): `empty` stands in for it. */
export function orEmpty<T>(res: Read<T>, empty: T, what: string): T {
  return must({ data: res.data ?? empty, error: res.error }, what);
}
