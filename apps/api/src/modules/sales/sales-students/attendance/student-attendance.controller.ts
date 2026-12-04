import { studentAttendanceRoutes } from '@ab/shared';
import { Controller } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { asResponse } from '@/common/http/returns';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { monthOf, StudentAttendanceService } from './student-attendance.service';

type AdminInput = RouteInputOf<typeof studentAttendanceRoutes.table>;

/** The same table on the admin's student file (GET /students/:id). */
@ApiBearerAuth()
@Controller()
export class StudentAttendanceController {
  constructor(private readonly attendance: StudentAttendanceService) {}

  @Route(studentAttendanceRoutes.table)
  async table(@RouteInput() { params, query }: AdminInput) {
    const month = monthOf(query, new Date());
    const table = await this.attendance.table(params.id, { month, mine: true });
    return asResponse(studentAttendanceRoutes.table.response, table);
  }
}
