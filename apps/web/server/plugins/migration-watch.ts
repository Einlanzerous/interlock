import { startMigrationWatch } from '../utils/healthz-db'

/** Starts at boot, so the answer is in memory before the database can be lost. */
export default defineNitroPlugin(() => {
  startMigrationWatch(useRuntimeConfig().latestShippedMigration)
})
