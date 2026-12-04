import { test, expect, type Page } from '@playwright/test'

/** Switch the simulation through the active view's `dmnSimulation` service. */
async function toggle(page: Page, active?: boolean) {
  await page.evaluate(
    value =>
      (
        window as unknown as {
          __modeler: { getActiveViewer(): { get(name: string): { toggle(active?: boolean): void } } }
        }
      ).__modeler
        .getActiveViewer()
        .get('dmnSimulation')
        .toggle(value),
    active,
  )
}

async function openTable(page: Page) {
  await page.evaluate(() =>
    (window as unknown as { __openDecisionTable(id: string): void }).__openDecisionTable('Decision_RecommendBike'),
  )
  await expect(page.locator('.dmn-decision-table-container')).toBeVisible()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('status')).toHaveAttribute('data-state', 'ready')
})

test('switching off in the table hides the form and the highlight and keeps the inputs', async ({ page }) => {
  await openTable(page)
  await page.locator('.dmn-sim-field').nth(0).locator('select').selectOption('Gravel')
  await page.locator('.dmn-sim-field').nth(1).locator('input').fill('2500')
  await page.locator('.dmn-sim-run').click()
  await expect(page.locator('tr.dmn-sim-match')).toHaveCount(1)

  await toggle(page, false)
  await expect(page.locator('.dmn-sim')).toHaveCount(0)
  await expect(page.locator('tr.dmn-sim-match')).toHaveCount(0)

  await toggle(page, true)
  await expect(page.locator('.dmn-sim-field').nth(1).locator('input')).toHaveValue('2500')
  await expect(page.locator('tr.dmn-sim-match')).toHaveCount(1)
})

test('the state survives switching from a decision table back to the DRD', async ({ page }) => {
  await page.locator('#btn-menu').click()
  await page.getByTestId('file-picker').selectOption('/chaining/inner-circle.dmn')
  await expect(page.locator('.dmn-sim-decision-requirements-diagram-panel')).toBeVisible()

  await toggle(page, false)
  await expect(page.locator('.dmn-sim-decision-requirements-diagram-panel')).toHaveCount(0)

  await page.locator('.drill-down-overlay').first().click()
  await expect(page.locator('.dmn-decision-table-container')).toBeVisible()
  await expect(page.locator('.dmn-sim')).toHaveCount(0)

  await toggle(page, true)
  await expect(page.locator('.dmn-sim')).toBeVisible()
  await page.locator('.view-drd-button').click()
  await expect(page.locator('.dmn-sim-decision-requirements-diagram-panel')).toBeVisible()
})
