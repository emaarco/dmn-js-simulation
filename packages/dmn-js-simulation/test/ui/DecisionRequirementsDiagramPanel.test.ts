// @vitest-environment jsdom
import { afterEach, describe, it, expect } from 'vitest'
import { createElement } from 'inferno-create-element'
import { render } from 'inferno'
import { DecisionRequirementsDiagramStore } from '../../src/simulation/DecisionRequirementsDiagramStore'
import { DecisionRequirementsDiagramPanel } from '../../src/ui/DecisionRequirementsDiagramPanel'

const translate = (template: string): string => `«${template}»`

function mountPanel(withTranslate: boolean, props: Record<string, unknown> = {}): HTMLElement {
  const store = new DecisionRequirementsDiagramStore(null)
  store.setModel({
    inputData: [{ id: 'InputData_1', name: 'month', label: 'Month', typeRef: 'integer' }],
    decisions: [],
  })
  const container = document.body.appendChild(document.createElement('div'))
  render(
    createElement(DecisionRequirementsDiagramPanel, {
      ...(withTranslate ? { store, translate } : { store }),
      ...props,
    }),
    container,
  )
  return container
}

const texts = (container: HTMLElement) => [
  container.querySelector('.dmn-sim-decision-requirements-diagram-title')!.textContent,
  ...Array.from(container.querySelectorAll('button'), button => button.textContent),
]

describe('DecisionRequirementsDiagramPanel', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('translates its title and actions', () => {
    expect(texts(mountPanel(true))).toEqual(['«Simulate DRD»', '«Simulate»', '«Reset»'])
  })

  it('renders the English texts without a translate function', () => {
    expect(texts(mountPanel(false))).toEqual(['Simulate DRD', 'Simulate', 'Reset'])
  })

  it('leaves out the Simulate button when it evaluates as you type', () => {
    const container = mountPanel(false, { evaluateOn: 'input' })
    expect(Array.from(container.querySelectorAll('button'), button => button.textContent)).toEqual(['Reset'])
  })
})
