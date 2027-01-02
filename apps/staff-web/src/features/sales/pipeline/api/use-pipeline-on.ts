import { crmSectionOn } from '@ab/settings';
import { usePublicConfig } from '@ab/web-kit';

/** crm_pipeline_enabled from the public settings; the landing functions never read it. */
export const usePipelineOn = (): boolean => crmSectionOn(usePublicConfig(), 'pipeline');
