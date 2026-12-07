/**
 * The input panel of the DRD simulation: one control per InputData leaf plus
 * Simulate / Reset. A thin view over `DecisionRequirementsDiagramStore`; the
 * fired-decision markers on the canvas are drawn by the integration layer.
 */
import { createElement } from 'inferno-create-element'
import { Component } from 'inferno'
import type { DecisionRequirementsDiagramStore } from '../simulation/DecisionRequirementsDiagramStore'
import type { EvaluateOn } from '../simulation/InputDebounce'
import { InputField } from './InputField'
import { ResetButton, type ResetButtonVariant } from './ResetButton'
import { untranslated, type Translate } from './utils/translate'
import { rootClassName, type Placement } from './utils/layout'

export interface DecisionRequirementsDiagramPanelProps extends Placement {
  store: DecisionRequirementsDiagramStore
  translate?: Translate
  /** `'input'` evaluates as the user types, so there is no Simulate button. */
  evaluateOn?: EvaluateOn
  /** `'icon'` renders Reset as an icon button. */
  resetButton?: ResetButtonVariant
}

export class DecisionRequirementsDiagramPanel extends Component<
  DecisionRequirementsDiagramPanelProps,
  { tick: number }
> {
  private unsubscribe?: () => void

  constructor(props: DecisionRequirementsDiagramPanelProps, context: unknown) {
    super(props, context)
    this.state = { tick: 0 }
  }

  override componentWillMount(): void {
    this.unsubscribe = this.props.store.subscribe(() => this.setState({ tick: this.state!.tick + 1 }))
  }

  override componentWillUnmount(): void {
    this.unsubscribe?.()
  }

  private readonly onRun = () => this.props.store.run()

  private readonly onReset = () => this.props.store.reset()

  override render(): any {
    const { store } = this.props
    const translate = this.props.translate ?? untranslated
    const model = store.getModel()
    if (!model) return null
    const values = store.getValues()

    return createElement(
      'div',
      {
        className: rootClassName('dmn-sim-decision-requirements-diagram-panel', this.props),
        // The inline layout drops the visible title; the group keeps its name.
        role: 'group',
        'aria-label': translate('Simulate DRD'),
      },
      this.props.layout === 'inline'
        ? null
        : createElement('div', { className: 'dmn-sim-decision-requirements-diagram-title' }, translate('Simulate DRD')),
      createElement(
        'div',
        { className: 'dmn-sim-decision-requirements-diagram-fields' },
        model.inputData.map(input =>
          createElement(
            'label',
            { className: 'dmn-sim-field', key: input.id },
            createElement('span', { className: 'dmn-sim-field-label' }, input.label),
            createElement(InputField, {
              input,
              value: values[input.id],
              onChange: (value: string) => store.setValue(input.id, value),
              translate,
            }),
          ),
        ),
      ),
      createElement(
        'div',
        { className: 'dmn-sim-decision-requirements-diagram-actions' },
        this.props.evaluateOn === 'input'
          ? null
          : createElement(
              'button',
              { type: 'button', className: 'dmn-sim-run', onClick: this.onRun },
              translate('Simulate'),
            ),
        createElement(ResetButton, { variant: this.props.resetButton, translate, onReset: this.onReset }),
      ),
    )
  }
}
