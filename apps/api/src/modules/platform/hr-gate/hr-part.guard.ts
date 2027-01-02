import { hrPartSchema, type HrPart as Part } from '@ab/settings';
import {
  applyDecorators,
  type CanActivate,
  type ExecutionContext,
  Injectable,
  SetMetadata,
  UseGuards,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { HrPartGate } from './hr-part.gate';

const PART = 'hr:part';

/** Asks HrPartGate before a route marked with @HrPart. */
@Injectable()
export class HrPartGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly gate: HrPartGate,
  ) {}

  /** A mark that names no part is a mistake in the code: it throws rather than opens the route. */
  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const marks = [ctx.getHandler(), ctx.getClass()];
    await this.gate.assertOn(hrPartSchema.parse(this.reflector.getAllAndOverride(PART, marks)));
    return true;
  }
}

/** A route or controller of an HR part: 404 hr_part_off while the part is not live. */
export const HrPart = (part: Part): MethodDecorator & ClassDecorator =>
  applyDecorators(SetMetadata(PART, part), UseGuards(HrPartGuard));
