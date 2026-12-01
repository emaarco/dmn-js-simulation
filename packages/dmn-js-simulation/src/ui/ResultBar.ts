import { createElement } from 'inferno-create-element'
import { Component } from 'inferno'
import type { EvaluationResult } from '../domain/results'
import { formatValue } from './utils/formatValue'
import { untranslated, type Translate } from './utils/translate'

export interface ResultBarProps {
  result: EvaluationResult
  translate?: Translate
}

/** The result line — output pills, aggregation, violation and reported rules. */
export class ResultBar extends Component<ResultBarProps> {
  private get translate(): Translate {
    return this.props.translate ?? untranslated
  }

  override render(): any {
    const { result } = this.props
    const miss = result.matchedRuleIndices.length === 0
    const className =
      'dmn-sim-result' + (miss ? ' dmn-sim-result--miss' : '') + (result.violation ? ' dmn-sim-result--warn' : '')

    return createElement(
      'div',
      { className },
      createElement('span', { className: 'dmn-sim-arrow' }, '→'),
      this.renderOutputs(result),
      result.violation
        ? createElement(
            'span',
            { className: 'dmn-sim-violation' },
            `⚠ ${this.translate(result.violation.template, result.violation.replacements)}`,
          )
        : null,
      this.renderReportedRules(result.reportedRuleIndices),
    )
  }

  private renderOutputs(result: EvaluationResult): any {
    if (result.aggregation) {
      return createElement(
        'span',
        { className: 'dmn-sim-output' },
        `${result.aggregation.fn}(${result.aggregation.output}) = `,
        createElement('strong', null, formatValue(result.aggregation.value)),
      )
    }
    if (!result.outputs.length) {
      return createElement('span', { className: 'dmn-sim-none' }, this.translate('no matching rule'))
    }
    return result.outputs.map((output, oi) =>
      createElement(
        'span',
        { className: 'dmn-sim-output', key: oi },
        Object.keys(output).map(key =>
          createElement('span', { key }, `${key} = `, createElement('strong', null, formatValue(output[key]))),
        ),
      ),
    )
  }

  private renderReportedRules(reportedRuleIndices: number[]): any {
    if (!reportedRuleIndices.length) return null
    const rules = reportedRuleIndices.map(i => i + 1).join(', ')
    const template = reportedRuleIndices.length > 1 ? 'Rules {rules}' : 'Rule {rules}'
    return createElement('span', { className: 'dmn-sim-rule' }, this.translate(template, { rules }))
  }
}
