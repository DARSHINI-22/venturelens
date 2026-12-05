import { detectOperationalBottlenecks } from './bottlenecks.ts';
import { DEFAULT_FIELD_CONFIDENCE } from './defaults.ts';
import { computeFailurePoints } from './failurePoints.ts';
import { calculateFinancialMetrics, sanitizeInputs } from './financials.ts';
import { runMonteCarloSimulation } from './monteCarlo.ts';
import { generateScenarioComparison, type CustomScenarioConfig } from './scenarios.ts';
import { evaluateSurvival } from './survival.ts';
import type {
  BusinessInputs,
  FieldConfidenceMap,
  FullSimulationBundle,
} from './types.ts';

export function executeFullSimulation(params: {
  id: string;
  businessId: string;
  userId: string;
  name: string;
  inputs: BusinessInputs;
  confidence?: FieldConfidenceMap;
  customScenarios?: CustomScenarioConfig[];
}): FullSimulationBundle {
  const cleanInputs = sanitizeInputs(params.inputs);
  const financials = calculateFinancialMetrics(cleanInputs);
  const monteCarlo = runMonteCarloSimulation(cleanInputs);
  const survival = evaluateSurvival(cleanInputs, financials, monteCarlo);
  const failurePoints = computeFailurePoints(cleanInputs);
  const bottlenecks = detectOperationalBottlenecks(cleanInputs);
  const scenarios = generateScenarioComparison(cleanInputs, params.customScenarios ?? []);

  return {
    id: params.id,
    businessId: params.businessId,
    userId: params.userId,
    name: params.name,
    seed: cleanInputs.randomSeed,
    iterations: cleanInputs.iterations,
    durationMonths: cleanInputs.simulationDurationMonths,
    inputs: cleanInputs,
    confidence: params.confidence ?? DEFAULT_FIELD_CONFIDENCE,
    financials,
    monteCarlo,
    survival,
    failurePoints,
    bottlenecks,
    scenarios,
    createdAt: new Date().toISOString(),
  };
}
