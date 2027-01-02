import { packageRenewalRoutes as routes, type RenewalPreview } from '@ab/shared';
import { Controller } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Route } from '@/common/http/route';
import { RenewalPreviewService } from './preview/renewal-preview.service';

/** The list behind the switch of the package renewal (docs/30 §6). */
@ApiBearerAuth()
@Controller()
export class RenewalsController {
  constructor(private readonly previews: RenewalPreviewService) {}

  @Route(routes.preview)
  preview(): Promise<RenewalPreview> {
    return this.previews.preview();
  }
}
