/**
 * The `table-js` didi module for decision-table simulation. Register it under the
 * dmn-js Modeler/Viewer `decisionTable` key:
 *
 *   new DmnModeler({
 *     decisionTable: { additionalModules: [ DmnSimulationTableModule ] }
 *   })
 */
import { SimulationStore } from '../../simulation/SimulationStore'
import type { SimulationInputs } from '../../simulation/SimulationInputs'
import { DmnSimulation } from '../DmnSimulation'
import { TableSimulation } from './TableSimulation'

const DmnSimulationTableModule = {
  __init__: ['dmnSimulationTable'],
  simulationStore: ['type', SimulationStore],
  // What the `dmnSimulation` service reads and sets the inputs through.
  dmnSimulationInputs: ['factory', ['simulationStore', (store: SimulationStore): SimulationInputs => store]],
  dmnSimulation: ['type', DmnSimulation],
  dmnSimulationTable: ['type', TableSimulation],
}

export default DmnSimulationTableModule
