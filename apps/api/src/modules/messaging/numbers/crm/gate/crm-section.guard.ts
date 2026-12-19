import { crmSectionSchema, type CrmSection as Section } from '@ab/settings';
import {
  applyDecorators,
  type CanActivate,
  type ExecutionContext,
  Injectable,
  SetMetadata,
  UseGuards,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { CrmSectionGate } from './crm-gate';

const SECTION = 'crm:section';

/** Runs CrmSectionGate before a handler or controller of a CRM section; none = nothing to check. */
@Injectable()
export class CrmSectionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly gate: CrmSectionGate,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const named: unknown = this.reflector.getAllAndOverride(SECTION, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    const section = crmSectionSchema.safeParse(named);
    if (section.success) await this.gate.assertOn(section.data);
    return true;
  }
}

/** A new route of a CRM section: 404 crm_section_off while that section is switched off. */
export const CrmSection = (section: Section): MethodDecorator & ClassDecorator =>
  applyDecorators(SetMetadata(SECTION, section), UseGuards(CrmSectionGuard));
