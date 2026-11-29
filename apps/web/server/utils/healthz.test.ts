import { describe, expect, test } from 'bun:test'
import { createApp, toWebHandler } from 'h3'
import { createHealthzHandler, summarizeMigrations, watchMigrations } from './healthz'

const SHA = '08679beff57e82e4749793b73bd7337bfeb796e8'
const RELEASE = { APP_VERSION: '1.5.0', GIT_SHA: SHA }
const APPLIED = { applied: 2, latest: '0002_b.sql' }

function serve(options: Partial<Parameters<typeof createHealthzHandler>[0]> = {}) {
  const app = createApp()
  app.use(
    createHealthzHandler({
      probeDatabase: async () => {},
      migrations: () => APPLIED,
      env: RELEASE,
      ...options,
    }),
  )
  const handle = toWebHandler(app)
  return (path = '/healthz') => handle(new Request(`http://localhost${path}`))
}

describe('GET /healthz', () => {
  test('200 carries the contract and nothing else', async () => {
    const res = await serve()()

    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('application/json')
    const body = await res.json()
    expect(body).toEqual({
      status: 'ok',
      version: '1.5.0',
      sha: SHA,
      started_at: new Date(performance.timeOrigin).toISOString(),
      migrations: APPLIED,
    })
    expect(body.started_at).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/)
  })

  test('503 carries the same identity and new fields as 200, and no error detail', async () => {
    let up = true
    const get = serve({
      probeDatabase: async () => {
        if (!up) throw new Error('connect ECONNREFUSED db.internal:5432')
      },
    })

    const healthy = await get()
    up = false
    const degraded = await get()

    expect(healthy.status).toBe(200)
    expect(degraded.status).toBe(503)
    expect(degraded.headers.get('content-type')).toContain('application/json')
    const { status: before, ...identity } = await healthy.json()
    const { status: after, ...degradedIdentity } = await degraded.json()
    expect([before, after]).toEqual(['ok', 'degraded'])
    expect(degradedIdentity).toStrictEqual(identity)
    expect(Object.keys(degradedIdentity)).toEqual(['version', 'sha', 'started_at', 'migrations'])
  })

  test('a probe that never answers is a 503, not a hung request', async () => {
    const res = await serve({ probeDatabase: () => new Promise(() => {}), deadlineMs: 10 })()
    expect(res.status).toBe(503)
  })

  test('concurrent requests share one probe', async () => {
    let probes = 0
    const get = serve({
      probeDatabase: async () => {
        probes += 1
        await Bun.sleep(10)
      },
    })

    await Promise.all([get(), get(), get()])
    expect(probes).toBe(1)
    await get()
    expect(probes).toBe(2)
  })

  test('unread migrations are null, never omitted or zero', async () => {
    const body = await (await serve({ migrations: () => null })()).json()
    expect(body).toHaveProperty('migrations', null)
  })

  test.each([
    ['unset', {}],
    ['blank', { APP_VERSION: '', GIT_SHA: '' }],
    ['a moving tag and a short sha', { APP_VERSION: 'latest', GIT_SHA: '08679be' }],
    ['a v prefix and a non-hex sha', { APP_VERSION: 'v1.5.0', GIT_SHA: 'z'.repeat(40) }],
  ])('%s build identity reads dev and null', async (_, env) => {
    const body = await (await serve({ env })()).json()
    expect(body.version).toBe('dev')
    expect(body).toHaveProperty('sha', null)
  })

  test('only the exact path is served', async () => {
    const get = serve()
    expect((await get('/healthz?x=1')).status).toBe(200)
    expect((await get('/healthz/')).status).toBe(404)
  })
})

describe('summarizeMigrations', () => {
  test('counts what was read and names the newest', () => {
    expect(summarizeMigrations(['0002_b.sql', '0001_a.sql'])).toEqual(APPLIED)
  })

  test('zero read is applied 0 with a null latest', () => {
    expect(summarizeMigrations([])).toEqual({ applied: 0, latest: null })
  })

  test('an id that is overlong or holds control characters is unreadable', () => {
    expect(summarizeMigrations(['0001_a\n.sql'])).toBeNull()
    expect(summarizeMigrations([`${'x'.repeat(129)}.sql`])).toBeNull()
  })
})

describe('watchMigrations', () => {
  /** Plays one scripted read per call, repeating the last. */
  function script(...steps: Array<string[] | Error>) {
    let calls = 0
    return {
      calls: () => calls,
      read: async () => {
        const step = steps[Math.min(calls++, steps.length - 1)]!
        if (step instanceof Error) throw step
        return step
      },
    }
  }

  const until = async (done: () => boolean) => {
    for (let i = 0; i < 200 && !done(); i++) await Bun.sleep(2)
    expect(done()).toBe(true)
  }

  test('re-reads until the shipped migration is applied, then holds that answer', async () => {
    const source = script(
      new Error('relation "schema_migrations" does not exist'),
      ['0001_a.sql'],
      ['0001_a.sql', '0002_b.sql'],
      new Error('database gone'),
    )
    const watch = watchMigrations({ read: source.read, expected: '0002_b.sql', retryMs: 1 })
    expect(watch.current()).toBeNull()

    await until(() => watch.current()?.applied === 2)
    await Bun.sleep(20)

    expect(source.calls()).toBe(3)
    expect(watch.current()).toEqual(APPLIED)
    watch.stop()
  })

  test('a failed read keeps the last successful one', async () => {
    const source = script(['0001_a.sql'], new Error('database gone'))
    const watch = watchMigrations({ read: source.read, expected: '0002_b.sql', retryMs: 1 })

    await until(() => source.calls() >= 3)

    expect(watch.current()).toEqual({ applied: 1, latest: '0001_a.sql' })
    watch.stop()
  })

  test('a read that hangs is abandoned and retried', async () => {
    let calls = 0
    const watch = watchMigrations({
      read: () => (calls++ === 0 ? new Promise(() => {}) : Promise.resolve(['0002_b.sql'])),
      expected: '0002_b.sql',
      retryMs: 1,
      deadlineMs: 5,
    })

    await until(() => watch.current() !== null)
    watch.stop()
  })
})
