import { applyDecorators, Controller } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { HrPart } from '@/modules/people/staff/gate';

/** Every controller of the staff file: signed in, and 404 hr_part_off while the part is off. */
export const StaffFileController = (): ClassDecorator =>
  applyDecorators(ApiBearerAuth(), HrPart('staff_file'), Controller());
