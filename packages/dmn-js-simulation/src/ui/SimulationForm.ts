/**
 * The simulation UI rendered above a dmn-js decision table: an input form (one
 * control per table input), Simulate / Reset actions, and a result bar showing
 * the hit-policy outcome. It is an Inferno component so dmn-js renders it into
 * its own component tree via the `table.before` slot.
 *
 * It renders nothing while the `dmnSimulation` service reports the simulation
 * off, and follows its `dmnSimulation.toggle` event.
 *
 * The component is a thin view over `SimulationStore`: it reads the model /
 * values / result and calls back into the store. Row highlighting is a separate
 * concern handled by the integration layer, which also subscribes to the store.
 */
import { createElement } from 'inferno-create-element'
import { Component } from 'inferno'
import type { SimulationStore } from '../simulation/SimulationStore'
import { TOGGLE_EVENT } from '../simulation/SimulationSwitch'
import type { EvaluateOn } from '../simulation/InputDebounce'
import { InputField } from './InputField'
import { ResultBar } from './ResultBar'
import { ResetButton, type ResetButtonVariant } from './ResetButton'
import { untranslated, type Translate } from './utils/translate'
import { rootClassName, type Placement } from './utils/layout'

interface SimulationActivity {
  isActive(): boolean
}
interface ToggleEvents {
  on(event: string, callback: () => void): void
  off(event: string, callback: () => void): void
}

export interface SimulationFormProps extends Placement {
  /** `'input'` evaluates as the user types, so there is no Simulate button. */
  evaluateOn?: EvaluateOn
  /** `'icon'` renders Reset as an icon button. */
  resetButton?: ResetButtonVariant
}

export class SimulationForm extends Component<SimulationFormProps, { tick: number }> {
  private readonly store: SimulationStore
  private readonly translate: Translate
  private readonly activity: SimulationActivity | null
  private readonly events: ToggleEvents | null
  private unsubscribe?: () => void

  constructor(props: SimulationFormProps, context: any) {
    super(props, context)
    this.store = context.injector.get('simulationStore')
    this.translate = context.injector.get('translate', false) ?? untranslated
    this.activity = context.injector.get('dmnSimulation', false)
    this.events = context.injector.get('eventBus', false)
    this.state = { tick: 0 }
  }

  override componentWillMount(): void {
    this.unsubscribe = this.store.subscribe(this.rerender)
    this.events?.on(TOGGLE_EVENT, this.rerender)
  }

  override componentWillUnmount(): void {
    this.unsubscribe?.()
    this.events?.off(TOGGLE_EVENT, this.rerender)
  }

  private readonly rerender = () => this.setState({ tick: this.state!.tick + 1 })

  private readonly onSubmit = (event: Event) => {
    event.preventDefault()
    this.store.run()
  }

  private readonly onRun = () => this.store.run()

  private readonly onReset = () => this.store.reset()

  override render(): any {
    const model = this.store.getModel()
    if (!model || this.activity?.isActive() === false) return null

    const values = this.store.getValues()
    const result = this.store.getResult()
    const inline = this.props.layout === 'inline'

    const fields = model.inputs.map((input, i) =>
      createElement(
        'label',
        { className: 'dmn-sim-field', key: input.id },
        createElement('span', { className: 'dmn-sim-field-label' }, input.label),
        createElement(InputField, {
          input,
          value: values[i],
          onChange: (value: string) => this.store.setValue(i, value),
          translate: this.translate,
        }),
      ),
    )
    const run =
      this.props.evaluateOn === 'input'
        ? null
        : createElement(
            'button',
            {
              // A plain button, not a submit: native min/max guidance must never
              // block running the simulation (e.g. an out-of-range value → a miss).
              type: 'button',
              className: 'dmn-sim-run',
              title: this.translate('Run the simulation'),
              onClick: this.onRun,
            },
            this.translate('Simulate'),
          )
    const reset = createElement(ResetButton, {
      variant: this.props.resetButton,
      translate: this.translate,
      onReset: this.onReset,
    })
    // Always rendered, so a screen reader announces each result, also the first and also without a Simulate click.
    const resultBar = createElement(
      'div',
      { className: 'dmn-sim-result-region', role: 'status' },
      result ? createElement(ResultBar, { result, translate: this.translate }) : null,
    )

    // Inline, the result sits in the row before Reset; stacked, it gets a line of its own.
    return createElement(
      'div',
      { className: rootClassName('dmn-sim', this.props) },
      createElement(
        'form',
        { className: 'dmn-sim-inputs', onSubmit: this.onSubmit },
        fields,
        run,
        inline ? resultBar : null,
        reset,
      ),
      inline ? null : resultBar,
    )
  }
}
