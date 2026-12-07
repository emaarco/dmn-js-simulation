import { test, expect, type Page } from '@playwright/test'

/** Open the menu, then pick an example model (the picker lives in the dropdown). */
async function selectExample(page: Page, value: string) {
  await page.locator('#btn-menu').click()
  await page.getByTestId('file-picker').selectOption(value)
  await expect(page.getByTestId('status')).toHaveAttribute('data-state', 'ready')
}

async function openDecisionTable(page: Page, decisionId: string) {
  await page.evaluate(
    id => (window as unknown as { __openDecisionTable(id: string): void }).__openDecisionTable(id),
    decisionId,
  )
}

test.describe("dmn-js's read-only Viewer with the host options (?bar&viewer)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?bar&viewer')
    await expect(page.getByTestId('status')).toHaveAttribute('data-state', 'ready')
  })

  test('evaluates a decision table as the user types, in the bar', async ({ page }) => {
    await openDecisionTable(page, 'Decision_RecommendBike')
    const bar = page.getByTestId('simulation-bar')
    await expect(bar.locator('.dmn-sim.dmn-sim--inline.dmn-sim--hosted')).toBeVisible()
    await expect(page.locator('.dmn-decision-table-container [contenteditable="true"]')).toHaveCount(0)

    await bar.locator('.dmn-sim-field').nth(0).locator('select').selectOption('Gravel')
    await bar.locator('.dmn-sim-field').nth(1).locator('input').fill('2500')

    await expect(bar.locator('.dmn-sim-result')).toContainText('Gravel Pro')
    await expect(page.locator('tr.dmn-sim-match')).toHaveCount(1)

    await bar.getByRole('button', { name: 'Reset' }).click()
    await expect(page.locator('tr.dmn-sim-match')).toHaveCount(0)
  })

  test('simulates a DRD and centres named badges under the fired decisions', async ({ page }) => {
    await selectExample(page, '/chaining/inner-circle.dmn')
    const fields = page.getByTestId('simulation-bar').locator('.dmn-sim-field')
    await fields.filter({ hasText: 'Age' }).locator('input').fill('25')
    await fields.filter({ hasText: 'Annual Spend' }).locator('input').fill('1500')

    const badges = page.locator('.dmn-sim-badge')
    await expect(badges).toHaveText(['Segment = "core"', 'Offer = "InnerCircle"'])
    const decision = await page.locator('[data-element-id="Decision_Segment"]').boundingBox()
    const badge = await badges.first().boundingBox()
    expect(Math.abs(badge!.x + badge!.width / 2 - (decision!.x + decision!.width / 2))).toBeLessThan(1)
  })

  test('the Simulation button switches the Viewer simulation off and on', async ({ page }) => {
    await openDecisionTable(page, 'Decision_RecommendBike')
    const bar = page.getByTestId('simulation-bar')
    const toggle = page.getByTestId('toggle-simulation')
    await toggle.click()
    await expect(bar.locator('.dmn-sim')).toHaveCount(0)
    await toggle.click()
    await expect(bar.locator('.dmn-sim')).toBeVisible()
  })
})

/** A host's island around the row: its height, the row's font size and tighter spacing. */
const compactHosts = [
  {
    name: 'a slide tile',
    height: 22,
    css: '--dmn-sim-inline-font-size: 9px; --dmn-sim-space-2: 4px; --dmn-sim-space-3: 7px; --dmn-sim-radius-md: 4px;',
  },
  {
    name: 'a workspace',
    height: 32,
    css: '--dmn-sim-inline-font-size: 12.5px; --dmn-sim-space-2: 6px; --dmn-sim-space-3: 12px; --dmn-sim-radius-md: 6px;',
  },
]

for (const host of compactHosts) {
  test(`fits the inline row into ${host.height}px, as in ${host.name}`, async ({ page }) => {
    await page.goto('/?bar')
    await expect(page.getByTestId('status')).toHaveAttribute('data-state', 'ready')
    await page.addStyleTag({
      content: `#simulation-bar { box-sizing: border-box; height: ${host.height}px; padding: 0 8px; display: flex; align-items: center; ${host.css} }`,
    })
    await openDecisionTable(page, 'Decision_RecommendBike')
    const bar = page.getByTestId('simulation-bar')
    await bar.locator('.dmn-sim-field').nth(0).locator('select').selectOption('Gravel')
    await bar.locator('.dmn-sim-field').nth(1).locator('input').fill('2500')
    await expect(bar.locator('.dmn-sim-result')).toContainText('Gravel Pro')

    const inner = await bar.evaluate(element => {
      const box = element.getBoundingClientRect()
      return { top: box.top + element.clientTop, bottom: box.top + element.clientTop + element.clientHeight }
    })
    const controls = bar.locator('.dmn-sim-input, .dmn-sim-reset, .dmn-sim-result')
    await expect(controls).toHaveCount(4)
    for (const box of await controls.evaluateAll(elements =>
      elements.map(element => element.getBoundingClientRect()),
    )) {
      // A native select rounds to a fraction of a pixel above its text.
      expect(box.top).toBeGreaterThanOrEqual(inner.top - 0.5)
      expect(box.bottom).toBeLessThanOrEqual(inner.bottom + 0.5)
    }
  })
}
