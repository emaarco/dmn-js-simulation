/**
 * The diagram-js didi module for DRD (whole-graph) simulation. Register it under
 * the dmn-js Modeler/Viewer `drd` key:
 *
 *   new DmnModeler({
 *     drd: { additionalModules: [ DmnSimulationDecisionRequirementsDiagramModule ] }
 *   })
 */
import { DecisionRequirementsDiagramSimulation } from './DecisionRequirementsDiagramSimulation'
import { DmnSimulation } from '../DmnSimulation'
import type { SimulationInputs } from '../../simulation/SimulationInputs'

const DmnSimulationDecisionRequirementsDiagramModule = {
  __init__: ['dmnSimulationDecisionRequirementsDiagram'],
  dmnSimulation: ['type', DmnSimulation],
  dmnSimulationDecisionRequirementsDiagram: ['type', DecisionRequirementsDiagramSimulation],
  // What the `dmnSimulation` service reads and sets the inputs through.
  dmnSimulationInputs: [
    'factory',
    [
      'dmnSimulationDecisionRequirementsDiagram',
      (simulation: DecisionRequirementsDiagramSimulation): SimulationInputs => simulation.inputs,
    ],
  ],
}

export default DmnSimulationDecisionRequirementsDiagramModule
