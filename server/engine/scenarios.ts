import { calculateFinancialMetrics, sanitizeInputs } from './financials.ts';
import { runMonteCarloSimulation } from './monteCarlo.ts';
import { evaluateSurvival } from './survival.ts';
import type { BusinessInputs, ScenarioComparisonResult, ScenarioOutcome } from './types.ts';

export interface CustomScenarioConfig {
  name: string;
  demandMultiplier: number; // e.g. 1.15 for +15%
  priceMultiplier: number; // e.g. 1.05
  variableCostMultiplier: number; // e.g. 0.90
  fixedCostMultiplier: number; // e.g. 1.00
  growthDelta: number; // e.g. 0.02
}

export function evaluateScenario(
  id: string,
  name: string,
  label: string,
  description: string,
  adjustmentsSummary: string[],
  inputs: BusinessInputs,
  mcIterations = 2500
): ScenarioOutcome {
  const clean = sanitizeInputs(inputs);
  const financials = calculateFinancialMetrics(clean);
  const monteCarlo = runMonteCarloSimulation(clean, mcIterations);
  const survival = evaluateSurvival(clean, financials, monteCarlo);

  return {
    id,
    name,
    label,
    description,
    adjustmentsSummary,
    inputs: clean,
    financials,
    monteCarlo,
    survival,
  };
}

export function generateScenarioComparison(
  rawBaseline: BusinessInputs,
  customConfigs: CustomScenarioConfig[] = []
): ScenarioComparisonResult {
  const base = sanitizeInputs(rawBaseline);
  const scenarioIterations = Math.min(3000, Math.max(1000, base.iterations));

  // Optimistic: +20% demand, +5% price, -10% variable costs, +2% monthly growth, lower volatility
  const optimisticInputs: BusinessInputs = {
    ...base,
    expectedDailyOrders: Number((base.expectedDailyOrders * 1.2).toFixed(2)),
    sellingPrice: Number((base.sellingPrice * 1.05).toFixed(2)),
    rawMaterialCost: Number((base.rawMaterialCost * 0.9).toFixed(2)),
    packagingCost: Number((base.packagingCost * 0.9).toFixed(2)),
    deliveryCost: Number((base.deliveryCost * 0.92).toFixed(2)),
    monthlyGrowthRate: Math.min(0.5, base.monthlyGrowthRate + 0.02),
    demandVolatility: Math.max(0.05, base.demandVolatility * 0.8),
  };

  // Pessimistic: -25% demand, -4% price pressure, +15% variable cost, +10% fixed cost, -2% monthly growth, higher volatility
  const pessimisticInputs: BusinessInputs = {
    ...base,
    expectedDailyOrders: Number((base.expectedDailyOrders * 0.75).toFixed(2)),
    sellingPrice: Number((base.sellingPrice * 0.96).toFixed(2)),
    rawMaterialCost: Number((base.rawMaterialCost * 1.15).toFixed(2)),
    packagingCost: Number((base.packagingCost * 1.12).toFixed(2)),
    deliveryCost: Number((base.deliveryCost * 1.15).toFixed(2)),
    monthlyRent: Number((base.monthlyRent * 1.05).toFixed(2)),
    utilities: Number((base.utilities * 1.15).toFixed(2)),
    marketingExpenses: Number((base.marketingExpenses * 1.1).toFixed(2)),
    monthlyGrowthRate: Math.max(-0.2, base.monthlyGrowthRate - 0.02),
    demandVolatility: Math.min(0.6, base.demandVolatility * 1.3),
    costVolatility: Math.min(0.5, base.costVolatility * 1.35),
  };

  const baseline = evaluateScenario(
    'baseline',
    'Baseline',
    'Baseline Plan',
    'Your current configured business assumptions with moderate market uncertainty.',
    ['Configured pricing, demand, cost structure, and volatility parameters'],
    base,
    scenarioIterations
  );

  const optimistic = evaluateScenario(
    'optimistic',
    'Optimistic',
    'Optimistic Case',
    'Stronger customer adoption, favorable unit cost efficiency, and calmer volatility.',
    [
      '+20% Daily Demand',
      '+5% Realized Price',
      '-10% Direct Unit Costs',
      '+2.0% Monthly Growth Lift',
    ],
    optimisticInputs,
    scenarioIterations
  );

  const pessimistic = evaluateScenario(
    'pessimistic',
    'Pessimistic',
    'Pessimistic Stress',
    'Demand contraction, supplier inflation, pricing pressure, and elevated uncertainty.',
    [
      '-25% Daily Demand',
      '-4% Discount Pressure',
      '+15% Unit Cost Inflation',
      '+10% Overhead Creep & -2% Growth',
    ],
    pessimisticInputs,
    scenarioIterations
  );

  const custom = customConfigs.map((cfg, idx) => {
    const customInputs: BusinessInputs = {
      ...base,
      expectedDailyOrders: Number((base.expectedDailyOrders * cfg.demandMultiplier).toFixed(2)),
      sellingPrice: Number((base.sellingPrice * cfg.priceMultiplier).toFixed(2)),
      rawMaterialCost: Number((base.rawMaterialCost * cfg.variableCostMultiplier).toFixed(2)),
      packagingCost: Number((base.packagingCost * cfg.variableCostMultiplier).toFixed(2)),
      deliveryCost: Number((base.deliveryCost * cfg.variableCostMultiplier).toFixed(2)),
      paymentProcessingFee: Number((base.paymentProcessingFee * cfg.variableCostMultiplier).toFixed(2)),
      otherVariableCost: Number((base.otherVariableCost * cfg.variableCostMultiplier).toFixed(2)),
      monthlyRent: Number((base.monthlyRent * cfg.fixedCostMultiplier).toFixed(2)),
      employeeSalaries: Number((base.employeeSalaries * cfg.fixedCostMultiplier).toFixed(2)),
      utilities: Number((base.utilities * cfg.fixedCostMultiplier).toFixed(2)),
      marketingExpenses: Number((base.marketingExpenses * cfg.fixedCostMultiplier).toFixed(2)),
      softwareSubscriptions: Number((base.softwareSubscriptions * cfg.fixedCostMultiplier).toFixed(2)),
      otherFixedExpenses: Number((base.otherFixedExpenses * cfg.fixedCostMultiplier).toFixed(2)),
      monthlyGrowthRate: Math.max(-0.3, Math.min(0.5, base.monthlyGrowthRate + cfg.growthDelta)),
    };
    return evaluateScenario(
      `custom-${idx + 1}`,
      cfg.name || `Custom ${idx + 1}`,
      cfg.name || `Custom Scenario ${idx + 1}`,
      'User-defined stress or growth hypothesis.',
      [
        `Demand x${cfg.demandMultiplier.toFixed(2)}`,
        `Price x${cfg.priceMultiplier.toFixed(2)}`,
        `Var Cost x${cfg.variableCostMultiplier.toFixed(2)}`,
        `Fixed Cost x${cfg.fixedCostMultiplier.toFixed(2)}`,
      ],
      customInputs,
      scenarioIterations
    );
  });

  return { optimistic, baseline, pessimistic, custom };
}
