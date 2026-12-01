// @vitest-environment jsdom
import { afterEach, describe, it, expect } from 'vitest'
import { createElement } from 'inferno-create-element'
import { render } from 'inferno'
import type { EvaluationResult } from '../../src/domain/results'
import { ResultBar } from '../../src/ui/ResultBar'

/** Marks every text that went through translate, with its replacements filled in. */
const translate = (template: string, replacements: Record<string, string> = {}): string =>
  `«${template.replace(/{([^}]+)}/g, (_, key: string) => replacements[key] ?? `{${key}}`)}»`

function renderResult(result: EvaluationResult, withTranslate = true): HTMLElement {
  const container = document.body.appendChild(document.createElement('div'))
  render(createElement(ResultBar, withTranslate ? { result, translate } : { result }), container)
  return container
}

const miss: EvaluationResult = { matchedRuleIndices: [], reportedRuleIndices: [], outputs: [] }

describe('ResultBar', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('translates the miss', () => {
    expect(renderResult(miss).querySelector('.dmn-sim-none')!.textContent).toBe('«no matching rule»')
  })

  it('translates the reported rules, one or several', () => {
    const one = renderResult({ matchedRuleIndices: [0], reportedRuleIndices: [0], outputs: [{ Out: 'A' }] })
    const several = renderResult({
      matchedRuleIndices: [0, 2],
      reportedRuleIndices: [0, 2],
      outputs: [{ Out: 'A' }, { Out: 'B' }],
    })

    expect(one.querySelector('.dmn-sim-rule')!.textContent).toBe('«Rule 1»')
    expect(several.querySelector('.dmn-sim-rule')!.textContent).toBe('«Rules 1, 3»')
  })

  it('translates the violation with its replacements', () => {
    const container = renderResult({
      matchedRuleIndices: [0, 1],
      reportedRuleIndices: [0],
      outputs: [{ Out: 'A' }],
      violation: {
        template: 'UNIQUE hit policy violated: {count} rules matched (expected at most one)',
        replacements: { count: '2' },
      },
    })

    expect(container.querySelector('.dmn-sim-violation')!.textContent).toBe(
      '⚠ «UNIQUE hit policy violated: 2 rules matched (expected at most one)»',
    )
  })

  it('renders the English texts without a translate function', () => {
    const container = renderResult(
      {
        matchedRuleIndices: [0, 1],
        reportedRuleIndices: [],
        outputs: [],
        violation: { template: '{policy} hit policy', replacements: { policy: 'PRIORITY' } },
      },
      false,
    )

    expect(container.querySelector('.dmn-sim-none')!.textContent).toBe('no matching rule')
    expect(container.querySelector('.dmn-sim-violation')!.textContent).toBe('⚠ PRIORITY hit policy')
  })
})
