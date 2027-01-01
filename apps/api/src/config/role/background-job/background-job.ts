import { appRole } from '@/config/role/app-role';
import { kickOptionsOf } from '@/config/role/kick-options';
import { kickWorker } from '@/config/role/worker-kick';
import type { JobHooks } from './job-gate.types';
import { ROLE_JOBS } from './role-jobs';

type Method = (this: unknown, ...args: unknown[]) => unknown;
type JobClass = abstract new (...args: never[]) => object;
type Proto = Record<string, unknown>;

interface BackgroundJobOptions {
  /** The job's name in the internal kick route (/internal/jobs/:name/kick). */
  name: string;
  /** Its «run now» method, called from request handlers (an enqueue, an admin retry). */
  kick?: string;
}

/** The jobs a request may kick, by name: the worker's kick route looks them up here. */
const KICKABLE = new Map<string, { job: JobClass; method: string }>();

export const kickable = (name: string): { job: JobClass; method: string } | undefined =>
  KICKABLE.get(name);

/** Every @BackgroundJob class, by name: the boot test checks each one is off in `api` and on in `worker`. */
const JOBS = new Map<string, JobClass>();

export const backgroundJobs = (): ReadonlyMap<string, JobClass> => JOBS;

/** Read on every call: tests set APP_ROLE. */
const here = () => ROLE_JOBS[appRole()];

const noop: Method = () => undefined;

function method(proto: Proto, key: string): Method {
  const own = proto[key];
  if (typeof own !== 'function') throw new Error(`@BackgroundJob: ${key}() is missing`);
  return own as Method;
}

const optional = (proto: Proto, key: string): Method =>
  typeof proto[key] === 'function' ? method(proto, key) : noop;

/**
 * Boot and shutdown go through the role with the class's own hooks. Every job gets a shutdown hook,
 * so a worker marks it ended even when its class has none (it must never start after a SIGTERM).
 */
function gateLifecycle(proto: Proto, name: string): void {
  const boot = method(proto, 'onApplicationBootstrap');
  const stop = optional(proto, 'beforeApplicationShutdown');
  const hooks = (job: object): JobHooks => ({
    start: () => boot.apply(job),
    stop: () => stop.apply(job),
  });
  proto.onApplicationBootstrap = function gatedBoot(this: object): unknown {
    return here().boot(this, hooks(this), name);
  };
  proto.beforeApplicationShutdown = function gatedStop(this: object): unknown {
    return here().shutdown(this, hooks(this), name);
  };
}

function gateKick(proto: Proto, name: string, key: string): void {
  const run = method(proto, key);
  proto[key] = function gatedKick(this: unknown, ...args: unknown[]): unknown {
    // A kick's options (lane, wait) travel to the worker's route (docs/42 42-7, 42-8).
    const elsewhere = () => kickWorker(name, kickOptionsOf(args[0]));
    return here().kick(() => run.apply(this, args), elsewhere, name);
  };
}

/**
 * The one switch of the process roles (docs/09): a job's timers start in onApplicationBootstrap,
 * which runs only where APP_ROLE runs jobs (worker, all), and in a worker only while it holds the
 * worker lease (docs/09 «Worker handover»). A `taker` runs the heavy work alone. In an `api`
 * process it does nothing, and the job's `kick` (if named) goes to the worker over the internal
 * network instead of running here, so two API copies never run the outbox sender, the reminders or
 * the Google sync, and PDFs never render beside requests. The rows' claims and dedup keys stay as
 * the second wall. Event listeners (onModuleInit) are request-driven and are not gated.
 */
export function BackgroundJob(opts: BackgroundJobOptions): (job: JobClass) => void {
  return (job) => {
    const proto = job.prototype as unknown as Proto;
    if (JOBS.has(opts.name)) throw new Error(`@BackgroundJob: ${opts.name} is declared twice`);
    gateLifecycle(proto, opts.name);
    JOBS.set(opts.name, job);
    if (!opts.kick) return;
    gateKick(proto, opts.name, opts.kick);
    KICKABLE.set(opts.name, { job, method: opts.kick });
  };
}
