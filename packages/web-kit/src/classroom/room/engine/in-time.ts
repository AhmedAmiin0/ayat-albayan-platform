/** The job's own end, or a rejection once `ms` have passed: a stalled import() never settles. */
export function inTime<T>(job: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error('timeout')), ms);
  });
  return Promise.race([job, late]).finally(() => clearTimeout(timer));
}
