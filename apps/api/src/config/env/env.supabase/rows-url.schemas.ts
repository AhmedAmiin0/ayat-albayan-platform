import { BlockList, isIPv4 } from 'node:net';
import { z } from 'zod';

const INSIDE = new BlockList();
INSIDE.addSubnet('127.0.0.0', 8);
INSIDE.addSubnet('10.0.0.0', 8);
INSIDE.addSubnet('172.16.0.0', 12);
INSIDE.addSubnet('192.168.0.0', 16);
INSIDE.addSubnet('100.64.0.0', 10);

/** A container or localhost: a public host always has a dot (an IPv6 address, a colon). */
const DOTLESS = /^[a-z0-9_-]+$/;
const ORIGIN = /^https?:\/\/[^/\\?#@\s]+$/;

const isInside = (host: string): boolean =>
  DOTLESS.test(host) || (isIPv4(host) && INSIDE.check(host));

const secureOrInside = (raw: string): boolean => {
  const url = URL.parse(raw);
  return url?.protocol === 'https:' || isInside(url?.hostname ?? '');
};

/**
 * An origin without a path. Plain http only inside our own network: the master key and typed
 * passwords travel there.
 */
export const rowsUrl = z
  .url()
  .regex(ORIGIN, 'an http(s) origin without a user, path or closing slash')
  .refine(secureOrInside, 'https, or http to a private address');
