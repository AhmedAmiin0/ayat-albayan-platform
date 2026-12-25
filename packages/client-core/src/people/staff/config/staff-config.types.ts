import type { hrConfigRoutes, HrPartToggle, HrSettingsView, HrValuesPatch } from '@ab/shared';
import type { RouteQueryOptions, StaleWrite } from '../../../core/query';

export type HrSettingsQuery = RouteQueryOptions<(typeof hrConfigRoutes)['view']>;

export interface HrSettingsMutations {
  /** 409 hr_part_not_built for a part to come, hr_part_needs while the one it needs is off. */
  setPart: StaleWrite<HrPartToggle, HrSettingsView>;
  saveValues: StaleWrite<HrValuesPatch, HrSettingsView>;
}
