// telemetry.e2e.mts - THIS FORK IS DARK, and the running app says so.
//
// The fork compiles in no analytics endpoint (src/main/telemetry/net.ts), so nothing can be
// sent. What a person would SEE is asserted here against the real app:
//   * the main process reports `endpointConfigured: false`,
//   * the first-run "we collect usage data" bar never appears (a notice about nothing is a lie),
//   * and no batch has ever left (`lastBatch` is null).
// The unit pins live in tests/telemetryNet.test.mts (THE DARK PIN).
//
// Run: `npm run test:e2e -- telemetry`.
import type { Page } from 'playwright-core'
import { buildIfStale, check, countOf, dumpArtifacts, failures, reportRun, settle } from './appHarness.mjs'
import { mainWindow, makeUserData, removeUserData } from './appWindow.mjs'
import { launchOnFixture, stageFixture } from './logFixture.mjs'

const NAV_OVERVIEW = '[data-testid="nav-overview"]'
const NOTICE = '[data-testid="telemetry-notice"]'

interface Payload {
  endpointConfigured: boolean
  lastBatch: unknown
}

function readPayload(page: Page): Promise<Payload> {
  return page.evaluate(() => (window as unknown as { eq: { getTelemetryPayload: () => Promise<Payload> } }).eq.getTelemetryPayload())
}

async function main(): Promise<void> {
  buildIfStale()
  const userData = makeUserData()
  const log = stageFixture('e2e-telemetry.log')
  try {
    console.log('launch: a fresh install - the dark build says nothing is collected or sent...')
    const { app, close } = await launchOnFixture(log, { userData })
    try {
      const page = await mainWindow(app)
      await page.waitForSelector(NAV_OVERVIEW, { timeout: 60_000 })

      const payload = await readPayload(page)
      check('the running build has NO telemetry endpoint - this fork is dark', payload.endpointConfigured === false)
      check('no batch has ever left', payload.lastBatch === null)

      // Give the bar its chance to mount: the prefs and payload reads resolve within a few ticks.
      const shown = await settle(() => countOf(page, NOTICE), (n) => n > 0, { timeoutMs: 4_000 }).catch(() => 0)
      check('the first-run usage-data bar never appears', shown === 0, `${String(shown)} bars`)

      if (failures.length) await dumpArtifacts(page, 'telemetry-FAIL')
    } finally {
      await close()
    }
  } finally {
    await log.dispose()
    await removeUserData(userData)
  }
  reportRun()
}

main().catch((err: unknown) => {
  console.error('e2e: harness error -', err)
  process.exitCode = 1
})
