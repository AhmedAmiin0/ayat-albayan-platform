// What the two row-check tests share: the fake server's state and how to read its docker log.
export const CHECK =
  'docker compose -p ayat-albayan-staging run --rm --no-deps -T ayat-worker node dist/scripts/row-check.js';
const COPIES = ['ayat-api-a', 'ayat-api-b', 'ayat-api-c', 'ayat-api-d'];
export const UP = ['ayat-worker', 'ayat-pdf', ...COPIES, 'ayat-lb'];
export const MARK = '.roll-untouched';
export const refusing = ['dist/scripts/row-check.js'];
export const checks = (log) => log.filter((l) => l === CHECK).length;
export const changes = (log) => log.filter((l) => / (up|stop|rm|restart|exec) /.test(l));
