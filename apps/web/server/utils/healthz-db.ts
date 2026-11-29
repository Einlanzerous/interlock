import { appliedMigrations } from '@interlock/db'
import { Pool } from 'pg'
import { watchMigrations, type MigrationReport, type MigrationWatch } from './healthz'

/**
 * `/healthz`'s own connections, apart from the app's pool: a probe needs a deadline, and must
 * not wait behind slow application queries.
 */
let pool: Pool | undefined
let watch: MigrationWatch | undefined

function healthPool(): Pool {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) throw new Error('DATABASE_URL is not configured')
  if (!pool) {
    pool = new Pool({
      connectionString,
      max: 2,
      connectionTimeoutMillis: 3_000,
      query_timeout: 3_000,
    })
    // An idle client dropped by a database restart is the next probe's news, not a crash.
    pool.on('error', () => {})
  }
  return pool
}

export async function probeDatabase(): Promise<void> {
  await healthPool().query('select 1')
}

export function startMigrationWatch(expected: string): void {
  watch ??= watchMigrations({ read: async () => appliedMigrations(healthPool()), expected })
}

export function bootMigrations(): MigrationReport | null {
  return watch?.current() ?? null
}
