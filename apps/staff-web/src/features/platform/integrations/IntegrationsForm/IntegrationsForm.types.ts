import type { IntegrationConfigItem, IntegrationGroup } from '@ab/catalog';

export interface IntegrationsFormProps {
  items: IntegrationConfigItem[];
  query: string;
  onNote: (message: string) => void;
  /** Only these groups render; the save still covers every item (all when absent). */
  shown?: readonly IntegrationGroup[] | undefined;
  /** Asked to show a hidden group whose value blocks the save. */
  onReveal?: ((group: IntegrationGroup) => void) | undefined;
}
