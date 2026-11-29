import { DEV_VERSION, resolveBuildIdentity } from '@interlock/shared'
import { createError, defineEventHandler, setResponseHeader, setResponseStatus } from 'h3'

/**
 * The public `GET /healthz` of PRINCIPLES §4. It is unauthenticated, so the body is exactly
 * these fields: no database error text, no host names. A failed probe changes `status` and the
 * HTTP status and nothing else.
 */
export interface HealthzBody {
  status: 'ok' | 'degraded'
  /** Bare semver, or the literal `dev`. */
  version: string
  /** Full 40-char commit, or null. */
  sha: string | null
  /** When this process started, RFC 3339 UTC. */
  started_at: string
  /** Held in memory from boot; null when the schema state has not been read. */
  migrations: MigrationReport | null
}

export interface MigrationReport {
  applied: number
  /** The newest applied migration's id; null only when `applied` is 0. */
  latest: string | null
}

const BARE_SEMVER = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?$/
const FULL_SHA = /^[0-9a-f]{40}$/
const MAX_ID_LENGTH = 128
const PROBE_DEADLINE_MS = 4_000
const RETRY_MS = 5_000

const STARTED_AT = new Date(performance.timeOrigin).toISOString()

async function withDeadline<T>(work: () => Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`no answer within ${ms} ms`)), ms)
  })
  try {
    return await Promise.race([work(), deadline])
  } finally {
    clearTimeout(timer)
  }
}

/** Null for an id that is not fit to publish: a wrong or cut-off id is worse than none. */
export function summarizeMigrations(ids: readonly string[]): MigrationReport | null {
  const latest = [...ids].sort().at(-1) ?? null
  if (latest !== null && (latest.length > MAX_ID_LENGTH || /\p{C}/u.test(latest))) return null
  return { applied: ids.length, latest }
}

export interface MigrationWatch {
  current(): MigrationReport | null
  stop(): void
}

/**
 * Read the schema state at boot, for a process that does not migrate. The migrating process
 * starts alongside this one, so a first read can predate this release's migrations; holding it
 * would report the previous release's schema until the next restart. So: read until `expected`
 * is applied, then never again. Until then the report is the last successful read, and a failed
 * read keeps it.
 */
export function watchMigrations(options: {
  read: () => Promise<string[]>
  expected: string
  retryMs?: number
  deadlineMs?: number
}): MigrationWatch {
  const { read, expected, retryMs = RETRY_MS, deadlineMs = PROBE_DEADLINE_MS } = options
  let report: MigrationReport | null = null
  let timer: ReturnType<typeof setTimeout> | undefined
  let stopped = false
  let warned = false

  const attempt = async (): Promise<void> => {
    try {
      const ids = await withDeadline(read, deadlineMs)
      report = summarizeMigrations(ids)
      if (ids.includes(expected)) return
    } catch (err) {
      if (!warned) console.warn('[healthz] cannot read schema_migrations yet; retrying', err)
      warned = true
    }
    if (!stopped) timer = setTimeout(() => void attempt(), retryMs)
  }
  void attempt()

  return {
    current: () => report,
    stop() {
      stopped = true
      clearTimeout(timer)
    },
  }
}

export function createHealthzHandler(deps: {
  /** Resolves when the database answers, rejects when it does not. */
  probeDatabase: () => Promise<unknown>
  migrations: () => MigrationReport | null
  env?: Record<string, string | undefined>
  deadlineMs?: number
}) {
  const { probeDatabase, migrations, env, deadlineMs = PROBE_DEADLINE_MS } = deps
  let inFlight: Promise<boolean> | undefined

  // Shared between concurrent requests: an unauthenticated caller must not be able to stack
  // up database queries.
  const reachable = (): Promise<boolean> =>
    (inFlight ??= withDeadline(probeDatabase, deadlineMs)
      .then(
        () => true,
        () => false,
      )
      .finally(() => {
        inFlight = undefined
      }))

  return defineEventHandler(async (event): Promise<HealthzBody> => {
    // The router also matches `/healthz/`; only the exact path is public.
    if (event.path.split('?')[0] !== '/healthz') {
      throw createError({ statusCode: 404, statusMessage: 'Not Found' })
    }

    const up = await reachable()
    const build = resolveBuildIdentity(env)
    setResponseStatus(event, up ? 200 : 503)
    setResponseHeader(event, 'cache-control', 'no-store')
    return {
      status: up ? 'ok' : 'degraded',
      version: BARE_SEMVER.test(build.version) ? build.version : DEV_VERSION,
      sha: build.sha !== null && FULL_SHA.test(build.sha) ? build.sha : null,
      started_at: STARTED_AT,
      migrations: migrations(),
    }
  })
}
