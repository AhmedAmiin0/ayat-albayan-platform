import { Injectable } from '@nestjs/common';
import { can } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/verify-token';
import type { LinkRow } from '@/modules/finance/stripe/links/payment-links.repo';
import { SalesMoneyScope } from '@/modules/sales/sales-money';
import { AutomaticLinksRepo, LISTED } from './automatic-links.repo';

const newestFirst = (a: LinkRow, b: LinkRow): number =>
  Date.parse(b.created_at) - Date.parse(a.created_at);

/**
 * The links the platform made for finished packages (docs/30 §6). Their maker is only the person a
 * link must name (an admin for an unowned family), so an assistant who may renew the student
 * handles them like her own.
 */
@Injectable()
export class AutomaticLinks {
  constructor(
    private readonly links: AutomaticLinksRepo,
    private readonly scope: SalesMoneyScope,
  ) {}

  async mayHandle(link: LinkRow, user: AuthUser): Promise<boolean> {
    if (!(await this.links.has(link.id))) return false;
    const students = await this.renews(user);
    return students === null || students.includes(link.student_id);
  }

  /** Her own links with the automatic ones of the students she may renew. */
  async beside(own: readonly LinkRow[], user: AuthUser): Promise<LinkRow[]> {
    const automatic = await this.links.list(await this.renews(user));
    const each = new Map([...own, ...automatic].map((link) => [link.id, link]));
    return [...each.values()].toSorted(newestFirst).slice(0, LISTED);
  }

  /** The students whose renewals are hers; null = any. */
  private async renews(user: AuthUser): Promise<readonly string[] | null> {
    if (can(user, 'sales.renew_any')) return null;
    return (await this.scope.ownership(user))?.studentIds ?? null;
  }
}
