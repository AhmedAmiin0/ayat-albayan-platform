import { FinishedPackagesRepo } from './finished-packages.repo';
import { PreviewRows } from './preview-rows';
import { RenewalPreviewService } from './renewal-preview.service';

export { FinishedPackagesRepo, RenewalPreviewService };
/** What the list needs beside the facts, the templates, the quotes and the texts. */
export const PREVIEW_PROVIDERS = [RenewalPreviewService, FinishedPackagesRepo, PreviewRows];
