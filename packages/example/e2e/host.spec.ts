import { test, expect } from '@playwright/test'

/** The untyped slice of the dmn-js Modeler these tests reach into, as `window.__modeler`. */
interface Modeler {
  getActiveViewer(): { get(name: string): any }
}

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

  test('evaluates the entered values again after an edit of the table', async ({ page }) => {
    const bar = page.getByTestId('simulation-bar')
    await bar.locator('.dmn-sim-field').nth(0).locator('select').selectOption('Gravel')
    await bar.locator('.dmn-sim-field').nth(1).locator('input').fill('2500')
    await expect(bar.locator('.dmn-sim-result')).toContainText('Gravel Pro')

    await page.evaluate(() => {
      const viewer = (window as unknown as { __modeler: Modeler }).__modeler.getActiveViewer()
      const [firstRule] = viewer.get('sheet').getRoot().rows
      viewer.get('modeling').editCell(firstRule.cells[2].businessObject, '"Gravel Max"')
    })

    await expect(bar.locator('.dmn-sim-result')).toContainText('Gravel Max')
    await expect(page.locator('tr.dmn-sim-match')).toHaveCount(1)
  })

  test("sets the table's values through the dmnSimulation service", async ({ page }) => {
    const values = await page.evaluate(() => {
      const simulation = (window as unknown as { __modeler: Modeler }).__modeler.getActiveViewer().get('dmnSimulation')
      const ids = Object.keys(simulation.getValues())
      simulation.setValues({ [ids[0]]: 'Gravel', [ids[1]]: '2500' })
      return simulation.getValues()
    })

    expect(Object.values(values)).toEqual(['Gravel', '2500'])
    const bar = page.getByTestId('simulation-bar')
    await expect(bar.locator('.dmn-sim-field').nth(1).locator('input')).toHaveValue('2500')
    await expect(bar.locator('.dmn-sim-result')).toContainText('Gravel Pro')
  })

  test('shows the DRD inputs in the same bar once back in the DRD', async ({ page }) => {
    await page.locator('#btn-menu').click()
    await page.getByTestId('file-picker').selectOption('/chaining/inner-circle.dmn')
    const bar = page.getByTestId('simulation-bar')
    await expect(bar.locator('.dmn-sim-decision-requirements-diagram-panel')).toBeVisible()
    await expect(bar.locator('.dmn-sim')).toHaveCount(0)
  })
})

test.describe('the DRD in a host bar (?bar)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?bar')
    await expect(page.getByTestId('status')).toHaveAttribute('data-state', 'ready')
    await page.locator('#btn-menu').click()
    await page.getByTestId('file-picker').selectOption('/chaining/inner-circle.dmn')
    await expect(page.getByTestId('status')).toHaveAttribute('data-state', 'ready')
    await expect(page.getByTestId('simulation-bar').locator('.dmn-sim-field-label')).toHaveText(['Age', 'Annual Spend'])
  })

  test('runs the entered values again after an edit of the diagram', async ({ page }) => {
    const fields = page.getByTestId('simulation-bar').locator('.dmn-sim-field')
    await fields.filter({ hasText: 'Age' }).locator('input').fill('25')
    await fields.filter({ hasText: 'Annual Spend' }).locator('input').fill('1500')
    await expect(page.locator('.dmn-sim-badge')).toContainText(['core', 'InnerCircle'])

    await page.evaluate(() => {
      const viewer = (window as unknown as { __modeler: Modeler }).__modeler.getActiveViewer()
      viewer.get('modeling').updateLabel(viewer.get('elementRegistry').get('Decision_Offer'), 'Offer')
    })

    await expect(page.locator('.dmn-sim-badge')).toContainText(['core', 'InnerCircle'])
    await expect(page.locator('.djs-element.dmn-sim-fired')).toHaveCount(2)
  })

  test("sets the DRD's values through the dmnSimulation service, keyed by InputData id", async ({ page }) => {
    await page.evaluate(() => {
      const simulation = (window as unknown as { __modeler: Modeler }).__modeler.getActiveViewer().get('dmnSimulation')
      simulation.setValues({ InputData_Age: '25', InputData_AnnualSpend: '1500' })
    })

    const fields = page.getByTestId('simulation-bar').locator('.dmn-sim-field')
    await expect(fields.filter({ hasText: 'Age' }).locator('input')).toHaveValue('25')
    await expect(page.locator('.dmn-sim-badge')).toContainText(['core', 'InnerCircle'])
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
