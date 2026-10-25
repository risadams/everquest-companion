/**
 * Headless Electron test for the ZONE GUIDES tab (src/renderer/src/features/guides).
 *
 * One narrow path: the nav row mounts the guide, a ticked step survives leaving the tab and coming
 * back (a view unmounts on every tab switch, so state alone would lose it), the progress count
 * says so, and Reset clears it. Nothing here reads the game log; the fixture only gets the app
 * past its no-logs empty state.
 *
 * Run: `npm run test:e2e -- guides`
 */
import type { Page } from 'playwright-core'
import { buildIfStale, check, dumpArtifacts, failures, reportRun } from './appHarness.mjs'
import { mainWindow } from './appWindow.mjs'
import { launchOnFixture } from './logFixture.mjs'
import { settle, settleCount } from './settle.mjs'

const NAV = '[data-testid="nav-guides"]'
const NAV_MAPS = '[data-testid="nav-maps"]'
const VIEW = '[data-testid="guides-view"]'
const SECTION_ENTRY = '[data-testid="guides-section-entry"]'
const RESET = '[data-testid="guides-reset"]'

const ticked = (page: Page): Promise<number> =>
  page.evaluate((s) => document.querySelectorAll(`${s} input[type="checkbox"]:checked`).length, VIEW)

async function openGuides(page: Page): Promise<number> {
  await page.click(NAV)
  return settleCount(page, SECTION_ENTRY, 1)
}

async function main(): Promise<void> {
  buildIfStale()
  const { app, close } = await launchOnFixture('e2e-overview.log')
  let page: Page | null = null
  try {
    page = await mainWindow(app)
    const consoleErrors: string[] = []
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(m.text())
    })
    page.on('pageerror', (e) => consoleErrors.push(String(e)))

    check('the guide mounts from its nav row', (await openGuides(page)) >= 1)
    check('a fresh profile starts with nothing ticked', (await ticked(page)) === 0)

    await page.locator(`${SECTION_ENTRY} input[type="checkbox"]`).first().check()
    check('ticking a step marks it', (await ticked(page)) === 1)

    // The view must be GONE before the return trip, or this proves nothing.
    await page.click(NAV_MAPS)
    const gone = await settle(
      () => page!.evaluate((s) => document.querySelector(s) === null, VIEW),
      (g) => g
    )
    check('leaving the tab unmounts the guide', gone)

    await openGuides(page)
    check('the tick survives the round trip', (await ticked(page)) === 1)

    await page.click(RESET)
    check('Reset clears the ticks', (await ticked(page)) === 0)

    check('no renderer console errors', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '))
    await dumpArtifacts(page, failures.length ? 'guides-FAIL' : 'guides-pass')
  } finally {
    await close()
  }
  reportRun()
}

main().catch((err: unknown) => {
  console.error('e2e: harness error -', err)
  process.exitCode = 1
})
