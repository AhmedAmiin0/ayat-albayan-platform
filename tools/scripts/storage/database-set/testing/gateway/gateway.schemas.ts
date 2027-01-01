import { z } from 'zod';

const headerSchema = z.object({
  header: z.object({ key: z.string(), value: z.string() }),
  append_action: z.string(),
});
const principalSchema = z.object({
  header: z.object({ name: z.string(), string_match: z.strictObject({ exact: z.string() }) }),
});
const rulesSchema = z.object({
  action: z.literal('ALLOW'),
  policies: z.record(
    z.string(),
    z.object({ permissions: z.array(z.unknown()), principals: z.array(principalSchema) }),
  ),
});

const routeSchema = z.object({
  name: z.string(),
  match: z.union([z.strictObject({ path: z.string() }), z.strictObject({ prefix: z.string() })]),
  route: z.object({ cluster: z.string(), prefix_rewrite: z.string() }).optional(),
  direct_response: z.object({ status: z.int() }).optional(),
  typed_per_filter_config: z
    .record(
      z.string(),
      z.strictObject({ '@type': z.string(), rbac: z.object({ rules: rulesSchema }).optional() }),
    )
    .default({}),
});

const filterSchema = z.object({
  name: z.string(),
  typed_config: z.looseObject({
    '@type': z.string(),
    rules: rulesSchema.optional(),
    default_source_code: z.object({ filename: z.string() }).optional(),
  }),
});

const managerSchema = z.looseObject({
  access_log: z.tuple([
    z.object({
      typed_config: z.object({
        log_format: z.object({ text_format_source: z.object({ inline_string: z.string() }) }),
      }),
    }),
  ]),
  route_config: z.object({
    virtual_hosts: z.tuple([
      z.object({ request_headers_to_add: z.array(headerSchema), routes: z.array(routeSchema) }),
    ]),
  }),
  http_filters: z.array(filterSchema),
});

/** What the tests read of lds.yaml, as the gateway starts with it: one door, one chain. */
export const listenerSchema = z.object({
  resources: z.tuple([
    z.object({
      address: z.object({ socket_address: z.object({ port_value: z.int() }) }),
      filter_chains: z.tuple([
        z.object({ filters: z.tuple([z.object({ typed_config: managerSchema })]) }),
      ]),
    }),
  ]),
});

export type GatewayRules = z.infer<typeof managerSchema>;
export type GatewayRights = z.infer<typeof rulesSchema>;
