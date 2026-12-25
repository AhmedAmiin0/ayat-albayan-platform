import { Injectable } from '@nestjs/common';
import { AuditService } from '@/common/audit/audit.service';
import type { StaffLine } from './access.types';

/**
 * Who changed which staff file, in audit_log. A line names fields and never what they hold: a
 * phone, a last day or a reason stays in the file, behind its own right.
 */
@Injectable()
export class StaffJournal {
  constructor(private readonly audit: AuditService) {}

  write({ entity = 'staff_members', action, fields, ...line }: StaffLine): Promise<void> {
    return this.audit.record({
      ...{ ...line, entity, action: `staff.${action}` },
      ...(fields === undefined ? {} : { after: { fields: Object.keys(fields) } }),
    });
  }
}
