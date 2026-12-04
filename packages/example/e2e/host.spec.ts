import { test, expect } from '@playwright/test'

test.describe('the simulation in a host bar (?bar)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?bar')
    await expect(page.getByTestId('status')).toHaveAttribute('data-state', 'ready')
    await page.evaluate(() =>
      (window as unknown as { __openDecisionTable(id: string): void }).__openDecisionTable('Decision_RecommendBike'),
    )
  })

  test('renders the table inputs in the bar, in one row, without a Simulate button', async ({ page }) => {
    const bar = page.getByTestId('simulation-bar')
    await expect(bar.locator('.dmn-sim.dmn-sim--inline.dmn-sim--hosted')).toBeVisible()
    await expect(page.locator('.dmn-decision-table-container .dmn-sim')).toHaveCount(0)
    await expect(bar.locator('.dmn-sim-run')).toHaveCount(0)
  })

  test('evaluates as the user types', async ({ page }) => {
    const bar = page.getByTestId('simulation-bar')
    await bar.locator('.dmn-sim-field').nth(0).locator('select').selectOption('Gravel')
    await bar.locator('.dmn-sim-field').nth(1).locator('input').fill('2500')

    await expect(bar.locator('.dmn-sim-result')).toContainText('Gravel Pro')
    await expect(page.locator('tr.dmn-sim-match')).toHaveCount(1)
  })

  test('shows the DRD inputs in the same bar once back in the DRD', async ({ page }) => {
    await page.locator('#btn-menu').click()
    await page.getByTestId('file-picker').selectOption('/chaining/inner-circle.dmn')
    const bar = page.getByTestId('simulation-bar')
    await expect(bar.locator('.dmn-sim-decision-requirements-diagram-panel')).toBeVisible()
    await expect(bar.locator('.dmn-sim')).toHaveCount(0)
  })
})

test('the Simulation button switches the simulation off and on', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('status')).toHaveAttribute('data-state', 'ready')
  await page.evaluate(() =>
    (window as unknown as { __openDecisionTable(id: string): void }).__openDecisionTable('Decision_RecommendBike'),
  )
  const toggle = page.getByTestId('toggle-simulation')
  await expect(page.locator('.dmn-sim')).toBeVisible()

  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('.dmn-sim')).toHaveCount(0)

  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.dmn-sim')).toBeVisible()
})
