// @vitest-environment jsdom
/**
 * The decision-table module in dmn-js's read-only Viewer, as a host embeds it:
 * rendered into the host's container, in one row, evaluated as the user types.
 * (The DRD needs SVG layout jsdom does not have; the example's E2E covers it.)
 */
import { afterEach, describe, it, expect, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import DmnViewer from 'dmn-js/lib/Viewer'
import DmnSimulationModule, { type DmnSimulation } from '../../src'

const xml = readFileSync(resolve(process.cwd(), 'test/fixtures/hit-policies/first.dmn'), 'utf-8')

async function openViewer() {
  const canvas = document.body.appendChild(document.createElement('div'))
  const host = document.body.appendChild(document.createElement('div'))
  const viewer = new DmnViewer({
    container: canvas,
    common: {
      dmnSimulation: { container: host, layout: 'inline', evaluateOn: 'input', resetButton: 'icon' },
    },
    decisionTable: { additionalModules: [DmnSimulationModule.decisionTable] },
    drd: { additionalModules: [DmnSimulationModule.decisionRequirementsDiagram] },
  })
  await viewer.importXML(xml)
  const simulation = viewer.getActiveViewer().get<DmnSimulation>('dmnSimulation')
  return { viewer, canvas, host, simulation }
}

function type(input: HTMLInputElement, value: string) {
  input.value = value
  input.dispatchEvent(new Event('input'))
}

describe('the decision-table module in the dmn-js Viewer', () => {
  afterEach(() => {
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  it("renders one row into the host's container, without a Simulate button", async () => {
    const { viewer, canvas, host } = await openViewer()
    expect(viewer.getActiveView()?.type).toBe('decisionTable')
    expect(host.querySelector('.dmn-sim.dmn-sim--inline.dmn-sim--hosted')).not.toBeNull()
    expect(host.querySelector('.dmn-sim-run')).toBeNull()
    expect(host.querySelector('.dmn-sim-reset--icon')).not.toBeNull()
    expect(canvas.querySelector('.dmn-sim')).toBeNull()
  })

  it('evaluates as the user types and highlights the reported rule', async () => {
    const { canvas, host } = await openViewer()
    vi.useFakeTimers()
    type(host.querySelector<HTMLInputElement>('input.dmn-sim-input')!, '250')
    vi.runAllTimers()

    expect(host.querySelector('.dmn-sim-result')!.textContent).toContain('10%')
    expect(Array.from(canvas.querySelectorAll('tr.dmn-sim-match'), row => row.textContent)).toEqual([
      expect.stringContaining('10%'),
    ])
  })

  it('sets the values through the dmnSimulation service, keyed by input id, and evaluates them', async () => {
    const { canvas, host, simulation } = await openViewer()
    expect(simulation.getValues()).toEqual({ in_total: '' })

    simulation.setValues({ in_total: '250' })
    expect(host.querySelector<HTMLInputElement>('input.dmn-sim-input')!.value).toBe('250')
    expect(host.querySelector('.dmn-sim-result')!.textContent).toContain('10%')
    expect(canvas.querySelectorAll('tr.dmn-sim-match')).toHaveLength(1)
  })

  it('carries the values typed in one viewer into another', async () => {
    const tile = await openViewer()
    vi.useFakeTimers()
    type(tile.host.querySelector<HTMLInputElement>('input.dmn-sim-input')!, '600')
    vi.runAllTimers()
    vi.useRealTimers()

    const fullscreen = await openViewer()
    fullscreen.simulation.setValues(tile.simulation.getValues())
    expect(fullscreen.simulation.getValues()).toEqual({ in_total: '600' })
    expect(fullscreen.host.querySelector('.dmn-sim-result')!.textContent).toContain('20%')
  })

  it('empties the container on toggle() and renders the row again', async () => {
    const { host, simulation } = await openViewer()
    simulation.toggle()
    expect([simulation.isActive(), host.innerHTML]).toEqual([false, ''])
    simulation.toggle()
    expect(host.querySelector('.dmn-sim')).not.toBeNull()
  })

  it('removes the row when the Viewer is destroyed', async () => {
    const { viewer, host } = await openViewer()
    viewer.destroy()
    expect(host.innerHTML).toBe('')
  })
})
