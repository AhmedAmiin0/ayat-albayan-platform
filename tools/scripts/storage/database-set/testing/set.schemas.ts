import { z } from 'zod';

const IMAGE = /^[\w./-]+:v?[\d.]+@sha256:[0-9a-f]{64}$/;
const image = z.string().regex(IMAGE);

/** The six numbers of versions.env, and nothing beside them. */
export const versionsSchema = z.strictObject({
  SET_POSTGRES: image,
  SET_AUTH: image,
  SET_REST: image,
  SET_REALTIME: image,
  SET_STORAGE: image,
  SET_GATEWAY: image,
});

const variables = z.record(z.string(), z.union([z.string(), z.number()]).transform(String));

const serviceSchema = z.looseObject({
  image: z.string(),
  container_name: z.string().optional(),
  mem_limit: z.string(),
  healthcheck: z.looseObject({ test: z.array(z.string()).min(2), interval: z.string() }),
  logging: z.strictObject({ driver: z.string(), options: z.record(z.string(), z.string()) }),
  depends_on: z.record(z.string(), z.strictObject({ condition: z.string() })).default({}),
  ports: z.array(z.string()).default([]),
  volumes: z.array(z.string()).default([]),
  env_file: z.array(z.string()).default([]),
  environment: variables.default({}),
  networks: z.record(z.string(), z.strictObject({ ipv4_address: z.string() })).default({}),
});

/** What the tests read of compose.yml. Strict at the top: a list of volumes would be a new key. */
export const composeSchema = z.strictObject({
  name: z.string(),
  'x-part': z.unknown(),
  services: z.record(z.string(), serviceSchema),
  networks: z.strictObject({
    default: z.strictObject({
      ipam: z.strictObject({
        config: z.tuple([
          z.strictObject({ subnet: z.string(), ip_range: z.string(), gateway: z.string() }),
        ]),
      }),
    }),
  }),
});

export type SetVersions = z.infer<typeof versionsSchema>;
export type SetCompose = z.infer<typeof composeSchema>;
