// The SQL defaults of the automations' settings readers (docs/77-crm-automations-plan, Data).
interface CrmPin {
  fn: string;
  key: string;
  re: RegExp;
  parse: (s: string) => unknown;
}

const switchPin = (key: string): RegExp =>
  new RegExp(
    `s\\.key = '${key}' and jsonb_typeof\\(s\\.value\\) = 'boolean'\\s*\\), (true|false)\\)`,
  );
const bool = (s: string): boolean => s === 'true';

export const CRM_PINS: CrmPin[] = [
  {
    fn: 'public.crm_automations_on',
    key: 'crm_automations_enabled',
    re: switchPin('crm_automations_enabled'),
    parse: bool,
  },
  {
    fn: 'public.crm_api_on',
    key: 'crm_api_enabled',
    re: switchPin('crm_api_enabled'),
    parse: bool,
  },
  {
    fn: 'public.crm_automation_facts',
    key: 'academy_timezone',
    re: /s\.key = 'academy_timezone'\),\s*'([^']+)'\)/,
    parse: String,
  },
];
