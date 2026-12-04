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

const DmnSimulationDecisionRequirementsDiagramModule = {
  __init__: ['dmnSimulationDecisionRequirementsDiagram'],
  dmnSimulation: ['type', DmnSimulation],
  dmnSimulationDecisionRequirementsDiagram: ['type', DecisionRequirementsDiagramSimulation],
}

export default DmnSimulationDecisionRequirementsDiagramModule
