import { OPTIONAL_DEPS_METADATA, OPTIONAL_PROPERTY_DEPS_METADATA } from '@nestjs/common/constants';
import type { InstanceWrapper } from '@nestjs/core/injector/instance-wrapper';
import type { Module } from '@nestjs/core/injector/module';
import { z } from 'zod';

// Nest puts these providers into every module, and these modules into every app.
const NEST = new Set(['ModuleRef', 'ApplicationConfig', 'InternalCoreModule', 'DiscoveryModule']);

const keysSchema = z.array(z.union([z.string(), z.number(), z.symbol()])).default([]);
/** A provider made from a plain value has no class to read. */
const targetSchema = z.instanceof(Object).catch({});
const classOf = z
  .instanceof(Object)
  .transform((o) => o.constructor.name)
  .catch('-');

/** Nest leaves a wrapper's lists out when it has none. */
const orNone = <T>(list: readonly T[] | undefined): readonly T[] => list ?? [];

/** What the metadata `key` marks as optional: parameter positions or property names. */
const optionalOf = ({ metatype }: InstanceWrapper, key: string): Set<string | number | symbol> =>
  new Set(keysSchema.parse(Reflect.getMetadata(key, targetSchema.parse(metatype))));

function neededBy(wrapper: InstanceWrapper): InstanceWrapper[] {
  const positions = optionalOf(wrapper, OPTIONAL_DEPS_METADATA);
  const names = optionalOf(wrapper, OPTIONAL_PROPERTY_DEPS_METADATA);
  return [
    ...orNone(wrapper.getCtorMetadata()).filter((_, i) => !positions.has(i)),
    ...orNone(wrapper.getPropertiesMetadata())
      .filter((p) => !names.has(p.key))
      .map((p) => p.wrapper),
  ];
}

const nameOf = ({ token }: InstanceWrapper): string =>
  typeof token === 'function' ? token.name : String(token);

/** `Token`, or `Token = Class`; Nest ends an APP_* token in a number of its own. */
function labelOf(wrapper: InstanceWrapper): string {
  const name = nameOf(wrapper);
  const built = classOf.parse(wrapper.instance);
  return name === built ? name : `${name.replace(/ \(UUID: .*\)$/, '')} = ${built}`;
}

/**
 * `Module Token` for every provider that nothing in these modules needs. The app still compiles
 * when one of them is gone; without any other provider it does not.
 */
export function untakenOf(modules: Module[]): string[] {
  const all = modules.flatMap((m) => [m.providers, m.controllers, m.injectables]);
  const needed = new Set(all.flatMap((group) => [...group.values()].flatMap(neededBy)));
  return modules
    .filter((m) => !NEST.has(m.name))
    .flatMap((m) =>
      [...m.providers.values()]
        .filter((p) => !needed.has(p) && p.metatype !== m.metatype && !NEST.has(nameOf(p)))
        .map((p) => `${m.name} ${labelOf(p)}`),
    );
}
