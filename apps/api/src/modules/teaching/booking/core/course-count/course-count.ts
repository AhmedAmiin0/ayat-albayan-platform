import type { CountFacts } from './course-count.types';

const paying = (left: number): number => Math.max(0, left);

/**
 * The lessons of a package without a date: what it has left, minus the lessons ahead it will pay
 * for. The packages pay in their order, so an earlier one takes the nearest lessons.
 */
export function leftToBook({ packages, id, ahead }: CountFacts): number {
  const at = packages.findIndex((p) => p.id === id);
  const earlier = packages.slice(0, Math.max(0, at)).reduce((n, p) => n + paying(p.left), 0);
  const left = paying(packages[at]?.left ?? 0);
  return left - Math.min(left, Math.max(0, ahead - earlier));
}
