import { crmTemplateLanguage, crmTemplateName, type CrmNamed } from '@ab/shared';
import type { WaLine } from '@ab/catalog';
import { Inject, Injectable } from '@nestjs/common';
import { TtlCache } from '@/common/infra/cache/ttl-cache';
import { ourStatus } from '@/modules/messaging/whatsapp/templates/sync/template-sync';
import {
  WHATSAPP_LINES,
  type MetaTemplate,
  type WhatsappLines,
} from '@/modules/messaging/whatsapp/whatsapp.types';

/** Each read is the line's whole template list, so rarely. */
const LIST_COPY_MS = 10 * 60_000;
const NONE: ReadonlySet<string> = new Set();

const sentAs = (name: string, language: string): string => `${name}:${language}`;

const approvedNames = (list: readonly MetaTemplate[]): ReadonlySet<string> =>
  new Set(
    list.filter((t) => ourStatus(t.status) === 'approved').map((t) => sentAs(t.name, t.language)),
  );

/**
 * Which templates a line's own WhatsApp account holds approved, read from that line's template
 * list (getTemplates: Meta's for meta / kapso, the CRM's stored rows for crm, since a re-sync is
 * slower than a send may wait; module mode: the line's default number). The registry keeps one
 * line per key, so a starter registered on chat may also be approved on the notifications number
 * under the same name. Read-only; an off line, a driver
 * without a list or a failed read is «not approved».
 */
@Injectable()
export class LineTemplates {
  private readonly copies = new Map<WaLine, TtlCache<ReadonlySet<string>>>();

  constructor(@Inject(WHATSAPP_LINES) private readonly lines: WhatsappLines) {}

  async approved(line: WaLine, template: CrmNamed): Promise<boolean> {
    if (!this.lines[line].configured()) return false;
    const names = await this.copyOf(line)
      .get()
      .catch(() => NONE);
    return names.has(sentAs(crmTemplateName(template), crmTemplateLanguage(template)));
  }

  private copyOf(line: WaLine): TtlCache<ReadonlySet<string>> {
    const read = async () => approvedNames(await this.lines[line].getTemplates('stored'));
    const copy = this.copies.get(line) ?? new TtlCache(LIST_COPY_MS, read);
    this.copies.set(line, copy);
    return copy;
  }
}
