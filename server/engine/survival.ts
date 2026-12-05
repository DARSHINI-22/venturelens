import type {
  BusinessInputs,
  FinancialMetrics,
  MonteCarloResult,
  SurvivalAssessment,
  SurvivalClassification,
  SurvivalRiskFactor,
} from './types.ts';

export function evaluateSurvival(
  inputs: BusinessInputs,
  financials: FinancialMetrics,
  monteCarlo: MonteCarloResult
): SurvivalAssessment {
  // Capital adequacy ratio: Starting Cash vs 6 months of fixed expenses (or total 6-mo worst-case burn)
  const sixMonthFixedBuffer = Math.max(1, financials.monthlyFixedExpenses * 6);
  const capitalAdequacyRatio = Number(
    (financials.totalStartingCash / sixMonthFixedBuffer).toFixed(2)
  );

  const survProb = monteCarlo.survivalProbability;
  const deplProb = monteCarlo.probabilityOfCashDepletion;
  const triggeredRules: string[] = [];

  let classification: SurvivalClassification;

  if (!financials.isUnitEconomicsViable) {
    classification = 'Critical Survival Risk';
    triggeredRules.push(
      `Contribution margin is non-positive ($${financials.contributionMarginPerUnit.toFixed(2)}/unit); every unit sold erodes cash.`
    );
  } else if (survProb < 35 || deplProb > 65 || (financials.cashRunwayMonths !== null && financials.cashRunwayMonths < 3 && !financials.isCashFlowPositive)) {
    classification = 'Critical Survival Risk';
    if (survProb < 35) {
      triggeredRules.push(`Simulated ${inputs.simulationDurationMonths}-month survival probability (${survProb}%) is below the 35% critical threshold.`);
    }
    if (financials.cashRunwayMonths !== null && financials.cashRunwayMonths < 3) {
      triggeredRules.push(`Baseline cash runway (${financials.cashRunwayMonths} months) leaves insufficient time to reach break-even.`);
    }
  } else if (survProb < 60 || deplProb > 40 || capitalAdequacyRatio < 0.75) {
    classification = 'High Risk';
    if (survProb < 60) {
      triggeredRules.push(`Survival probability (${survProb}%) falls below the 60% stability threshold.`);
    }
    if (capitalAdequacyRatio < 0.75) {
      triggeredRules.push(`Capital adequacy ratio (${capitalAdequacyRatio}x) covers less than 4.5 months of fixed overhead.`);
    }
  } else if (survProb < 80 || monteCarlo.probabilityOfNegativeMonthlyProfit > 35 || financials.monthlyOperatingProfit < 0) {
    classification = 'Moderate Risk';
    if (survProb < 80) {
      triggeredRules.push(`Survival probability (${survProb}%) is moderate (60%–79.9%); downside volatility can still pressure liquidity.`);
    }
    if (financials.monthlyOperatingProfit < 0) {
      triggeredRules.push(`Initial monthly operating profit ($${financials.monthlyOperatingProfit.toLocaleString()}) starts negative before growth compounds.`);
    }
    if (monteCarlo.probabilityOfNegativeMonthlyProfit > 35) {
      triggeredRules.push(`Monthly operating loss frequency (${monteCarlo.probabilityOfNegativeMonthlyProfit}%) exceeds 35%.`);
    }
  } else {
    classification = 'Strong Survival Outlook';
    triggeredRules.push(
      `Survival probability (${survProb}%) meets or exceeds the 80% resilience threshold with positive unit economics.`
    );
    if (capitalAdequacyRatio >= 1) {
      triggeredRules.push(`Capital adequacy ratio (${capitalAdequacyRatio}x) covers >= 6 months of fixed expenses.`);
    }
  }

  const mainRiskFactors: SurvivalRiskFactor[] = [];

  if (!financials.isUnitEconomicsViable) {
    mainRiskFactors.push({
      factor: 'Negative Unit Contribution Margin',
      severity: 'critical',
      detail: `Selling price ($${inputs.sellingPrice.toFixed(2)}) does not cover variable cost per unit ($${financials.variableCostPerUnit.toFixed(2)}).`,
    });
  } else if (financials.contributionMarginRatio < 0.3) {
    mainRiskFactors.push({
      factor: 'Thin Contribution Margin',
      severity: 'high',
      detail: `Contribution margin ratio is ${(financials.contributionMarginRatio * 100).toFixed(1)}%, leaving little room for cost inflation or discounting.`,
    });
  }

  if (financials.capacityLossOrdersPerDay > 0) {
    mainRiskFactors.push({
      factor: 'Operational Capacity Ceiling',
      severity: 'high',
      detail: `Demand (${financials.unconstrainedDailyDemand}/day) exceeds operational capacity (${financials.effectiveDailyDemand}/day), capping revenue upside.`,
    });
  }

  if (monteCarlo.probabilityOfNegativeMonthlyProfit > 30) {
    mainRiskFactors.push({
      factor: 'Frequent Monthly Operating Losses',
      severity: monteCarlo.probabilityOfNegativeMonthlyProfit > 60 ? 'critical' : 'high',
      detail: `${monteCarlo.probabilityOfNegativeMonthlyProfit}% of simulated operating months generate negative operating profit.`,
    });
  }

  if (capitalAdequacyRatio < 1.0) {
    mainRiskFactors.push({
      factor: 'Thin Liquidity Buffer',
      severity: capitalAdequacyRatio < 0.5 ? 'critical' : 'moderate',
      detail: `Total starting capital ($${financials.totalStartingCash.toLocaleString()}) covers ${(capitalAdequacyRatio * 6).toFixed(1)} months of fixed overhead.`,
    });
  }

  if (inputs.demandVolatility >= 0.25) {
    mainRiskFactors.push({
      factor: 'Elevated Demand Volatility',
      severity: 'moderate',
      detail: `Configured demand volatility (±${(inputs.demandVolatility * 100).toFixed(0)}%) creates wide cash swings across iterations.`,
    });
  }

  const explanation =
    `Assigned "${classification}" based on deterministic quantitative rules across ${monteCarlo.iterations.toLocaleString()} Monte Carlo trials over ${inputs.simulationDurationMonths} months. ` +
    `Cash survival probability is ${survProb}% (cash depletion risk: ${deplProb}%), while monthly operating loss probability is ${monteCarlo.probabilityOfNegativeMonthlyProfit}%. ` +
    (financials.breakEvenDailyDemand !== null
      ? `Baseline operating break-even requires ${financials.breakEvenDailyDemand} daily orders against ${financials.effectiveDailyDemand} effective daily orders.`
      : `Unit economics currently prevent operating break-even at any volume.`);

  return {
    classification,
    survivalProbability: survProb,
    cashDepletionProbability: deplProb,
    expectedRunwayMonths: financials.isCashFlowPositive ? null : monteCarlo.expectedRunwayMonths,
    isCashFlowPositive: financials.isCashFlowPositive,
    averageEndingCash: monteCarlo.averageEndingCash,
    capitalAdequacyRatio,
    monthlyOperatingProfit: financials.monthlyOperatingProfit,
    breakEvenDailyDemand: financials.breakEvenDailyDemand,
    triggeredRules,
    explanation,
    mainRiskFactors,
    disclaimer:
      'Simulations model stochastic outcomes from your configured assumptions and probability distributions. They are quantitative stress tests, not guaranteed future financial performance.',
  };
}
