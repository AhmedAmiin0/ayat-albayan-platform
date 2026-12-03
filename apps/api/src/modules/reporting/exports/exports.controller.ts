import type { DateRangeQuery } from '@ab/money';
import { exportRoutes as routes } from '@ab/shared';
import { Controller, Res } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Route } from '@/common/http/route';
import { ZodQuery } from '@/common/http/zod-inputs';
import { parseRange } from '@/modules/reporting/dashboard';
import { attachment } from './csv';
import { paymentsQuery, payoutMonth } from './export-query';
import { ExportsService, type CsvFile } from './exports.service';

/** The bit of the Fastify reply used here (no direct `fastify` dependency). */
interface HeaderReply {
  header(name: string, value: string): unknown;
}

function send(reply: HeaderReply, file: CsvFile): string {
  reply.header('Content-Type', 'text/csv; charset=utf-8');
  reply.header('Content-Disposition', attachment(file.filename));
  // Cross-origin web app (WEB_ORIGIN): let it read the file name.
  reply.header('Access-Control-Expose-Headers', 'Content-Disposition');
  return file.csv;
}

/**
 * CSV exports (R-RPT-03, R-TCH-04). `/payouts/:month.csv` can't be routed in Fastify. The range
 * and month keep their own 400 codes, which @RouteInput() would answer as validation_failed.
 */
@ApiBearerAuth()
@Controller()
export class ExportsController {
  constructor(private readonly exports: ExportsService) {}

  @Route(routes.students)
  async students(@Res({ passthrough: true }) reply: HeaderReply) {
    return send(reply, await this.exports.students());
  }

  @Route(routes.lessons)
  async lessons(
    @ZodQuery(routes.lessons.query, parseRange) range: DateRangeQuery,
    @Res({ passthrough: true }) reply: HeaderReply,
  ) {
    return send(reply, await this.exports.lessons(range));
  }

  @Route(routes.payments)
  async payments(
    @ZodQuery(routes.payments.query, paymentsQuery) query: ReturnType<typeof paymentsQuery>,
    @Res({ passthrough: true }) reply: HeaderReply,
  ) {
    return send(reply, await this.exports.payments(query.range, query.filter));
  }

  @Route(routes.payouts)
  async payouts(
    @ZodQuery(routes.payouts.query, payoutMonth) month: string,
    @Res({ passthrough: true }) reply: HeaderReply,
  ) {
    return send(reply, await this.exports.payouts(month));
  }
}
