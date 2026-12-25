/** A month (YYYY-MM, else the server's current month) as a half-open UTC window. */
export function monthWindow(asked: string | undefined, now: Date) {
  const month = asked ?? now.toISOString().slice(0, 7);
  const [year = 0, index = 1] = month.split('-').map(Number);
  const from = new Date(Date.UTC(year, index - 1, 1));
  const to = new Date(Date.UTC(year, index, 1));
  return { month, from: from.toISOString(), to: to.toISOString() };
}
