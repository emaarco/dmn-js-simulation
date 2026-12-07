// @vitest-environment jsdom
import { afterEach, describe, it, expect } from 'vitest'
import { createElement } from 'inferno-create-element'
import { Component, render } from 'inferno'
import type { DecisionModel } from '../../src/domain/model'
import { SimulationStore } from '../../src/simulation/SimulationStore'
import { SimulationForm } from '../../src/ui/SimulationForm'
import { fakeEventBus } from '../support/fakeEventBus'

const translate = (template: string): string => `«${template}»`

const model: DecisionModel = {
  decisionId: 'Decision_1',
  decisionName: 'Season',
  hitPolicy: 'UNIQUE',
  inputs: [{ id: 'Input_1', label: 'Month', expression: 'month', typeRef: 'integer', options: [] }],
  outputs: [],
  rules: [],
}

/** Mounts the form under the context table-js gives its slot components. */
function mountForm(services: Record<string, unknown>, props: Record<string, unknown> = {}): HTMLElement {
  const store = new SimulationStore()
  store.setModel(model)
  const injector = { get: (name: string) => ({ simulationStore: store, ...services })[name] ?? null }
  class Host extends Component {
    override getChildContext() {
      return { injector }
    }
    override render() {
      return createElement(SimulationForm, props)
    }
  }
  const container = document.body.appendChild(document.createElement('div'))
  render(createElement(Host, {}), container)
  return container
}

const buttonTexts = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('button'), button => [button.textContent, button.title])

describe('SimulationForm', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it("translates its actions with the viewer's translate service", () => {
    expect(buttonTexts(mountForm({ translate }))).toEqual([
      ['«Simulate»', '«Run the simulation»'],
      ['«Reset»', ''],
    ])
  })

  it('renders the English actions in a viewer without translate', () => {
    expect(buttonTexts(mountForm({}))).toEqual([
      ['Simulate', 'Run the simulation'],
      ['Reset', ''],
    ])
  })

  it('renders nothing while the simulation is off and appears once it is switched on', () => {
    let active = false
    const eventBus = fakeEventBus()
    const container = mountForm({ eventBus, dmnSimulation: { isActive: () => active } })
    expect(container.querySelector('.dmn-sim')).toBeNull()

    active = true
    eventBus.fire('dmnSimulation.toggle', { active })
    expect(container.querySelector('.dmn-sim')).not.toBeNull()
  })

  it('leaves out the Simulate button when it evaluates as you type', () => {
    const container = mountForm({}, { evaluateOn: 'input' })
    expect(container.querySelector('.dmn-sim-run')).toBeNull()
    expect(container.querySelector('.dmn-sim-reset')).not.toBeNull()
  })

  it('renders Reset as an icon when asked', () => {
    const reset = mountForm({ translate }, { resetButton: 'icon' }).querySelector('.dmn-sim-reset')!
    expect([reset.classList.contains('dmn-sim-reset--icon'), reset.getAttribute('aria-label')]).toEqual([
      true,
      '«Reset»',
    ])
  })

  it.each([['stacked'], ['inline']])(
    'announces results through a live region that is there before the first result (%s)',
    layout => {
      const container = mountForm({}, { layout })
      const region = container.querySelector('[role="status"]')
      expect(region).not.toBeNull()
      expect(region!.textContent).toBe('')
      ;(container.querySelector('.dmn-sim-run') as HTMLButtonElement).click()
      expect(container.querySelector('[role="status"]')).toBe(region)
      expect(region!.querySelector('.dmn-sim-result')).not.toBeNull()
    },
  )
})
