import { createHealthzHandler } from '../utils/healthz'
import { bootMigrations, probeDatabase } from '../utils/healthz-db'

/** Public by design (PRINCIPLES §4): the delivery reconciler carries no credentials. */
export default createHealthzHandler({ probeDatabase, migrations: bootMigrations })
