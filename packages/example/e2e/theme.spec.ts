import { test, expect, type Page } from '@playwright/test'

/** The colour a browser computes for `value`, so differently written colours compare equal. */
async function resolved(page: Page, value: string): Promise<string> {
  return page.evaluate(colour => {
    const probe = document.createElement('div')
    probe.style.color = colour
    document.body.appendChild(probe)
    const computed = getComputedStyle(probe).color
    probe.remove()
    return computed
  }, value)
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('status')).toHaveAttribute('data-state', 'ready')
  await page.evaluate(() =>
    (window as unknown as { __openDecisionTable(id: string): void }).__openDecisionTable('Decision_RecommendBike'),
  )
  await expect(page.locator('.dmn-sim')).toBeVisible()
})

test('follows the dmn-js tokens of its container', async ({ page }) => {
  await page.locator('.dmn-decision-table-container').evaluate(container => {
    container.style.setProperty('--bio-surface', 'rgb(30, 31, 34)')
    container.style.setProperty('--bio-text', 'rgb(230, 231, 235)')
  })

  const input = page.locator('.dmn-sim-input').first()
  await expect(input).toHaveCSS('background-color', await resolved(page, 'rgb(30, 31, 34)'))
  await expect(input).toHaveCSS('color', await resolved(page, 'rgb(230, 231, 235)'))
})

test('lets a :root override win over the dmn-js tokens', async ({ page }) => {
  await page.evaluate(() => document.documentElement.style.setProperty('--dmn-sim-accent', 'rgb(200, 0, 120)'))

  await expect(page.locator('.dmn-sim-run')).toHaveCSS('background-color', 'rgb(200, 0, 120)')
})

test('inherits the host font', async ({ page }) => {
  const containerFont = await page
    .locator('.dmn-decision-table-container')
    .evaluate(container => getComputedStyle(container).fontFamily)

  await expect(page.locator('.dmn-sim')).toHaveCSS('font-family', containerFont)
})
