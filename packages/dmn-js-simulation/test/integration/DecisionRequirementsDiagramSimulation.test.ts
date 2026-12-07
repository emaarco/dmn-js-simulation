// @vitest-environment jsdom
import { afterEach, describe, it, expect, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { DmnModdle } from 'dmn-moddle'
import { DecisionRequirementsDiagramSimulation } from '../../src/integration/decisionRequirementsDiagram/DecisionRequirementsDiagramSimulation'
import { ModelerBridge } from '../../src/simulation/ModelerBridge'
import type { ModdleElement } from '../../src/adapter/utils/moddle'
import { DmnSimulation, type DmnSimulationConfig } from '../../src/integration/DmnSimulation'
import { fakeEventBus } from '../support/fakeEventBus'

async function readDefinitions(fixture: string) {
  const xml = readFileSync(resolve(process.cwd(), 'test/fixtures', fixture), 'utf-8')
  const { rootElement } = await new DmnModdle().fromXML(xml)
  return rootElement as ModdleElement
}

async function mount(fixture = 'chaining/discount.dmn', translate: unknown = null, config?: DmnSimulationConfig) {
  const definitions = await readDefinitions(fixture)
  const parent = { getDefinitions: () => definitions }
  const container = document.body.appendChild(document.createElement('div'))
  const markers = new Set<string>()
  const overlays: string[] = []
  const badges: HTMLElement[] = []
  const canvas = {
    getContainer: () => container,
    addMarker: (el: { id: string }) => markers.add(el.id),
    removeMarker: (el: { id: string }) => markers.delete(el.id),
  }
  const elementRegistry = { get: (id: string) => ({ id }), filter: () => [] }
  const overlayService = {
    add: (el: { id: string }, _type: string, overlay: { html: HTMLElement }) => {
      badges.push(overlay.html)
      return overlays.push(el.id)
    },
    remove: () => {
      badges.splice(0)
      overlays.splice(0)
    },
  }
  const services: Record<string, unknown> = { _parent: parent, translate }
  const injector = { get: (name: string) => services[name] ?? null }
  const eventBus = fakeEventBus()
  const simulation = new DmnSimulation(eventBus as never, injector as never, config)
  new DecisionRequirementsDiagramSimulation(
    eventBus as never,
    canvas as never,
    elementRegistry as never,
    overlayService as never,
    injector as never,
    simulation,
    config,
  )
  eventBus.fire('import.done')
  const redrawCanvas = () => {
    markers.clear()
    overlays.splice(0)
  }
  return {
    container,
    markers,
    overlays,
    badges,
    eventBus,
    definitions,
    parent,
    redrawCanvas,
    simulation,
    bridge: ModelerBridge.forParent(parent)!,
  }
}

function drgElements(definitions: ModdleElement) {
  return definitions.drgElement as ModdleElement[]
}

function drgElement(definitions: ModdleElement, id: string) {
  return drgElements(definitions).find(element => element.id === id)!
}

function fieldLabels(container: HTMLElement) {
  return Array.from(container.querySelectorAll('.dmn-sim-field-label')).map(label => label.textContent)
}

function type(input: HTMLInputElement, value: string) {
  input.value = value
  input.dispatchEvent(new Event('input'))
}

function fieldInputs(container: HTMLElement) {
  return Array.from(container.querySelectorAll<HTMLInputElement>('input.dmn-sim-input'))
}

/** Age 25 and amount 150 fire both decisions of the discount fixture. */
function enterAgeAndAmount(container: HTMLElement) {
  const [age, amount] = fieldInputs(container)
  type(age, '25')
  type(amount, '150')
  return [age, amount]
}

describe('DecisionRequirementsDiagramSimulation', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('marks fired decisions after a run and clears them on reset', async () => {
    const { container, markers, overlays, bridge } = await mount()
    const [age] = enterAgeAndAmount(container)
    container.querySelector<HTMLButtonElement>('.dmn-sim-run')!.click()

    expect([...markers]).toEqual(['Decision_Level', 'Decision_Discount'])
    expect(overlays).toHaveLength(2)
    expect(bridge.getTableReflection('Decision_Discount')).not.toBeNull()

    container.querySelector<HTMLButtonElement>('.dmn-sim-reset')!.click()
    expect(markers.size).toBe(0)
    expect(age.value).toBe('')
    expect(bridge.getTableReflection('Decision_Discount')).toBeNull()
  })

  it('removes the panel on destroy', async () => {
    const { container, eventBus } = await mount()
    expect(container.querySelector('.dmn-sim-decision-requirements-diagram-panel')).not.toBeNull()
    eventBus.fire('diagram.destroy')
    expect(container.querySelector('.dmn-sim-decision-requirements-diagram-panel')).toBeNull()
  })

  it("renders the panel in the viewer's language", async () => {
    const { container } = await mount('chaining/discount.dmn', (template: string) => `«${template}»`)
    expect(container.querySelector('.dmn-sim-decision-requirements-diagram-title')!.textContent).toBe('«Simulate DRD»')
    expect(container.querySelector('.dmn-sim-run')!.textContent).toBe('«Simulate»')
  })

  it('shows the new name of an InputData renamed in the modeler', async () => {
    const { container, eventBus, definitions } = await mount()
    drgElement(definitions, 'InputData_Age').name = 'Years'
    eventBus.fire('elements.changed')
    expect(fieldLabels(container)).toEqual(['Years', 'Amount'])
  })

  it('keeps the entered values when the diagram is edited', async () => {
    const { container, eventBus, definitions, markers } = await mount()
    enterAgeAndAmount(container)
    drgElement(definitions, 'InputData_Age').name = 'Years'
    eventBus.fire('elements.changed')
    container.querySelector<HTMLButtonElement>('.dmn-sim-run')!.click()
    expect([...markers]).toEqual(['Decision_Level', 'Decision_Discount'])
  })

  it('removes the panel once the last InputData is deleted and brings it back when a new one is added', async () => {
    const { container, eventBus, definitions } = await mount()
    const panel = () => container.querySelector('.dmn-sim-decision-requirements-diagram-panel')
    definitions.drgElement = drgElements(definitions).filter(element => element.$type !== 'dmn:InputData')
    eventBus.fire('elements.changed')
    expect(panel()).toBeNull()

    const moddle = definitions.$model as DmnModdle
    drgElements(definitions).push(moddle.create('dmn:InputData', { id: 'InputData_Season', name: 'Season' }))
    eventBus.fire('elements.changed')
    expect(panel()).not.toBeNull()
    expect(fieldLabels(container)).toEqual(['Season'])
  })

  it('keeps the entered values when the user comes back from a decision table', async () => {
    const { container, eventBus, markers } = await mount()
    enterAgeAndAmount(container)
    eventBus.fire('import.done')
    container.querySelector<HTMLButtonElement>('.dmn-sim-run')!.click()
    expect([...markers]).toEqual(['Decision_Level', 'Decision_Discount'])
  })

  it('draws the last run again when the user comes back from a decision table', async () => {
    const { container, eventBus, markers, overlays, redrawCanvas } = await mount()
    enterAgeAndAmount(container)
    container.querySelector<HTMLButtonElement>('.dmn-sim-run')!.click()
    redrawCanvas()
    eventBus.fire('import.done')
    expect([...markers]).toEqual(['Decision_Level', 'Decision_Discount'])
    expect(overlays).toHaveLength(2)
  })

  it('drops the last run but keeps the values when a decision table was edited before coming back', async () => {
    const { container, eventBus, markers, definitions, redrawCanvas } = await mount()
    enterAgeAndAmount(container)
    container.querySelector<HTMLButtonElement>('.dmn-sim-run')!.click()
    const levelTable = drgElement(definitions, 'Decision_Level').decisionLogic as ModdleElement
    const [youngRule] = levelTable.rule as ModdleElement[]
    const [ageCondition] = youngRule.inputEntry as ModdleElement[]
    ageCondition.text = '< 20'
    redrawCanvas()
    eventBus.fire('import.done')
    expect(markers.size).toBe(0)
    expect(fieldInputs(container).map(input => input.value)).toEqual(['25', '150'])
  })

  it('clears the entered values when another file is opened', async () => {
    const { container, eventBus, parent } = await mount()
    enterAgeAndAmount(container)
    const otherFile = await readDefinitions('chaining/discount.dmn')
    parent.getDefinitions = () => otherFile
    eventBus.fire('import.done')
    expect(fieldInputs(container).map(input => input.value)).toEqual(['', ''])
  })

  it('simulates a diagram with a single decision', async () => {
    const { container, markers, overlays, simulation } = await mount('example.dmn')
    expect(simulation.isAvailable()).toBe(true)
    expect(fieldLabels(container)).toEqual(['Season', 'Number of Guests'])
    const [season, guests] = fieldInputs(container)
    type(season, 'Fall')
    type(guests, '8')
    container.querySelector<HTMLButtonElement>('.dmn-sim-run')!.click()
    expect([...markers]).toEqual(['Decision_Dish'])
    expect(overlays).toEqual(['Decision_Dish'])
  })

  it('shows no panel and is not available for a decision without input data', async () => {
    const { container, simulation } = await mount('hit-policies/first.dmn')
    expect(container.querySelector('.dmn-sim-decision-requirements-diagram-panel')).toBeNull()
    expect(simulation.isAvailable()).toBe(false)
  })

  it('announces when an edit makes the diagram unavailable or available again', async () => {
    const { eventBus, definitions, simulation } = await mount()
    const announced: unknown[] = []
    eventBus.on('dmnSimulation.availability', event => announced.push(event))
    const inputData = drgElements(definitions).filter(element => element.$type === 'dmn:InputData')

    definitions.drgElement = drgElements(definitions).filter(element => element.$type !== 'dmn:InputData')
    eventBus.fire('elements.changed')
    expect(simulation.isAvailable()).toBe(false)

    drgElements(definitions).push(...inputData)
    eventBus.fire('elements.changed')
    drgElement(definitions, 'InputData_Age').name = 'Years'
    eventBus.fire('elements.changed')
    expect(simulation.isAvailable()).toBe(true)
    expect(announced).toEqual([{ available: false }, { available: true }])
  })

  it('shows no panel while the simulation starts off and mounts it when switched on', async () => {
    const { container, simulation } = await mount('chaining/discount.dmn', null, { active: false })
    const panel = () => container.querySelector('.dmn-sim-decision-requirements-diagram-panel')
    expect(panel()).toBeNull()

    simulation.toggle(true)
    expect(panel()).not.toBeNull()
  })

  it('hides the panel and the last run while off and keeps the values for later', async () => {
    const { container, markers, overlays, simulation } = await mount()
    enterAgeAndAmount(container)
    container.querySelector<HTMLButtonElement>('.dmn-sim-run')!.click()

    simulation.toggle(false)
    expect(container.querySelector('.dmn-sim-decision-requirements-diagram-panel')).toBeNull()
    expect(markers.size).toBe(0)
    expect(overlays).toHaveLength(0)

    simulation.toggle(true)
    expect([...markers]).toEqual(['Decision_Level', 'Decision_Discount'])
    expect(fieldInputs(container).map(input => input.value)).toEqual(['25', '150'])
  })

  it('keeps the panel away after an edit while off', async () => {
    const { container, eventBus, simulation } = await mount()
    simulation.toggle(false)
    eventBus.fire('elements.changed')
    eventBus.fire('import.done')
    expect(container.querySelector('.dmn-sim-decision-requirements-diagram-panel')).toBeNull()
  })

  describe('in a host container', () => {
    const panelIn = (element: Element) => element.querySelector('.dmn-sim-decision-requirements-diagram-panel')

    it('renders the panel into the container, not the canvas, while the DRD is attached', async () => {
      const host = document.body.appendChild(document.createElement('div'))
      const { container: canvas, eventBus } = await mount('chaining/discount.dmn', null, { container: host })
      expect(panelIn(canvas)).toBeNull()
      expect(panelIn(host)).toBeNull()

      eventBus.fire('attach')
      expect(panelIn(host)!.classList.contains('dmn-sim--hosted')).toBe(true)
      expect(panelIn(canvas)).toBeNull()

      eventBus.fire('detach')
      expect(panelIn(host)).toBeNull()
    })

    it('asks a container function for the DRD view', async () => {
      const host = document.body.appendChild(document.createElement('div'))
      const pick = vi.fn(() => host)
      const { eventBus } = await mount('chaining/discount.dmn', null, { container: pick })
      eventBus.fire('attach')
      expect(pick).toHaveBeenCalledWith('drd')
      expect(panelIn(host)).not.toBeNull()
    })

    it('drops the title in one row when inline', async () => {
      const host = document.body.appendChild(document.createElement('div'))
      const { eventBus } = await mount('chaining/discount.dmn', null, { container: host, layout: 'inline' })
      eventBus.fire('attach')
      expect(panelIn(host)!.classList.contains('dmn-sim--inline')).toBe(true)
      expect(host.querySelector('.dmn-sim-decision-requirements-diagram-title')).toBeNull()
    })

    it('stays away while off and comes back when switched on', async () => {
      const host = document.body.appendChild(document.createElement('div'))
      const { eventBus, simulation } = await mount('chaining/discount.dmn', null, { container: host, active: false })
      eventBus.fire('attach')
      expect(panelIn(host)).toBeNull()
      simulation.toggle(true)
      expect(panelIn(host)).not.toBeNull()
    })
  })

  it('evaluates as the user types and shows no Simulate button when configured so', async () => {
    vi.useFakeTimers()
    try {
      const { container, markers } = await mount('chaining/discount.dmn', null, { evaluateOn: 'input' })
      expect(container.querySelector('.dmn-sim-run')).toBeNull()
      enterAgeAndAmount(container)
      vi.runAllTimers()
      expect([...markers]).toEqual(['Decision_Level', 'Decision_Discount'])
    } finally {
      vi.useRealTimers()
    }
  })

  it('runs the entered values again after an edit when evaluating as the user types', async () => {
    vi.useFakeTimers()
    try {
      const { container, eventBus, definitions, markers, overlays } = await mount('chaining/discount.dmn', null, {
        evaluateOn: 'input',
      })
      enterAgeAndAmount(container)
      vi.runAllTimers()
      drgElement(definitions, 'Decision_Discount').name = 'Discount (edited)'
      eventBus.fire('elements.changed')
      expect([...markers]).toEqual(['Decision_Level', 'Decision_Discount'])
      expect(overlays).toHaveLength(2)
    } finally {
      vi.useRealTimers()
    }
  })

  it('runs again when a decision table was edited before coming back, when evaluating as the user types', async () => {
    vi.useFakeTimers()
    try {
      const { container, eventBus, definitions, badges } = await mount('chaining/discount.dmn', null, {
        evaluateOn: 'input',
      })
      enterAgeAndAmount(container)
      vi.runAllTimers()
      const before = badges.map(badge => badge.textContent)
      const levelTable = drgElement(definitions, 'Decision_Level').decisionLogic as ModdleElement
      const [youngRule] = levelTable.rule as ModdleElement[]
      const [ageCondition] = youngRule.inputEntry as ModdleElement[]
      ageCondition.text = '< 20'
      eventBus.fire('import.done')
      expect(badges.map(badge => badge.textContent)).not.toEqual(before)
      expect(badges).not.toHaveLength(0)
    } finally {
      vi.useRealTimers()
    }
  })

  it.each([
    ['the viewer is destroyed', (m: Awaited<ReturnType<typeof mount>>) => m.eventBus.fire('diagram.destroy')],
    ['the simulation is switched off', (m: Awaited<ReturnType<typeof mount>>) => m.simulation.toggle(false)],
  ])('drops a pending run when %s', async (_, stop) => {
    vi.useFakeTimers()
    try {
      const mounted = await mount('chaining/discount.dmn', null, { evaluateOn: 'input' })
      enterAgeAndAmount(mounted.container)
      stop(mounted)
      vi.runAllTimers()
      expect(mounted.bridge.getTableReflection('Decision_Discount')).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('hands the Reset and badge options to the panel and the badges', async () => {
    const { container, badges } = await mount('chaining/discount.dmn', null, {
      resetButton: 'icon',
      badgeLabel: 'named',
      badgeAlign: 'center',
    })
    expect(container.querySelector('.dmn-sim-reset.dmn-sim-reset--icon')).not.toBeNull()
    enterAgeAndAmount(container)
    container.querySelector<HTMLButtonElement>('.dmn-sim-run')!.click()
    expect(badges.map(badge => [badge.textContent, badge.className])).toEqual([
      ['Level = "young"', 'dmn-sim-badge dmn-sim-badge--center'],
      ['Discount = 5', 'dmn-sim-badge dmn-sim-badge--center'],
    ])
  })
})
