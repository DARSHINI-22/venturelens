import {
  calculateFinancialMetrics,
  getMonthlyFixedExpenses,
  getVariableCostPerUnit,
  sanitizeInputs,
} from './financials.ts';
import type { BusinessInputs, FailurePoints } from './types.ts';

function survivesHorizon(inputs: BusinessInputs): boolean {
  const fin = calculateFinancialMetrics(inputs);
  return fin.monthlyProjections.every((p) => p.cashBalance > 0);
}

function recoversInitialCapital(inputs: BusinessInputs): boolean {
  const fin = calculateFinancialMetrics(inputs);
  return fin.initialInvestmentRecoveryMonths !== null;
}

function binarySearchThreshold(
  lowInit: number,
  highInit: number,
  predicate: (val: number) => boolean,
  findMinimum: boolean,
  steps = 36
): number | null {
  if (findMinimum) {
    if (!predicate(highInit)) return null;
    if (predicate(lowInit)) return lowInit;
    let lo = lowInit;
    let hi = highInit;
    for (let i = 0; i < steps; i++) {
      const mid = (lo + hi) / 2;
      if (predicate(mid)) hi = mid;
      else lo = mid;
    }
    return hi;
  } else {
    if (!predicate(lowInit)) return null;
    if (predicate(highInit)) return highInit;
    let lo = lowInit;
    let hi = highInit;
    for (let i = 0; i < steps; i++) {
      const mid = (lo + hi) / 2;
      if (predicate(mid)) lo = mid;
      else hi = mid;
    }
    return lo;
  }
}

export function computeFailurePoints(rawInputs: BusinessInputs): FailurePoints {
  const inputs = sanitizeInputs(rawInputs);
  const baseFin = calculateFinancialMetrics(inputs);
  const varCost = getVariableCostPerUnit(inputs);
  const fixedCost = getMonthlyFixedExpenses(inputs);

  // 1. Operating Break-even daily demand (analytical)
  const breakEvenDailyDemand = baseFin.breakEvenDailyDemand;

  // 2. Cash survival daily demand (numerical search ignoring production cap or keeping cap? Keep actual capacity cap so user sees true failure point)
  const maxTestDemand = Math.max(inputs.expectedDailyOrders * 5, 1000);
  const cashSurvivalDailyDemandRaw = binarySearchThreshold(
    0,
    maxTestDemand,
    (d) => survivesHorizon({ ...inputs, expectedDailyOrders: d }),
    true
  );
  const cashSurvivalDailyDemand =
    cashSurvivalDailyDemandRaw !== null ? Number(cashSurvivalDailyDemandRaw.toFixed(2)) : null;

  // 3. Initial investment recovery daily demand
  const recoveryDemandRaw = binarySearchThreshold(
    0,
    maxTestDemand,
    (d) => recoversInitialCapital({ ...inputs, expectedDailyOrders: d }),
    true
  );
  const investmentRecoveryDailyDemand =
    recoveryDemandRaw !== null ? Number(recoveryDemandRaw.toFixed(2)) : null;

  // 4. Minimum viable selling price (operating break-even at current effective demand)
  const currentMonthlyUnits = baseFin.effectiveDailyDemand * inputs.operatingDaysPerMonth;
  const minimumViableSellingPrice =
    currentMonthlyUnits > 0
      ? Number((varCost + fixedCost / currentMonthlyUnits).toFixed(2))
      : null;

  // 5. Cash survival selling price (numerical search)
  const cashSurvivalPriceRaw = binarySearchThreshold(
    0,
    Math.max(inputs.sellingPrice * 5, 2000),
    (p) => survivesHorizon({ ...inputs, sellingPrice: p }),
    true
  );
  const cashSurvivalSellingPrice =
    cashSurvivalPriceRaw !== null ? Number(cashSurvivalPriceRaw.toFixed(2)) : null;

  // 6. Maximum affordable variable cost per unit (to maintain >= 0 operating profit)
  const maxVarCostRaw =
    currentMonthlyUnits > 0
      ? inputs.sellingPrice - fixedCost / currentMonthlyUnits
      : null;
  const maximumAffordableVariableCost =
    maxVarCostRaw !== null ? Number(Math.max(0, maxVarCostRaw).toFixed(2)) : null;

  // 7. Maximum tolerable monthly fixed expenses (at current demand & price)
  const monthlyContribution =
    currentMonthlyUnits * (inputs.sellingPrice - varCost);
  const maximumTolerableFixedExpenses =
    monthlyContribution > 0 ? Number(monthlyContribution.toFixed(2)) : 0;

  // 8. Minimum initial capital required to survive the horizon (keeping additionalFunding & loanAmount fixed, varying initialCapital)
  const minCapitalRaw = binarySearchThreshold(
    0,
    Math.max(inputs.initialCapital * 10, fixedCost * inputs.simulationDurationMonths * 2, 100000),
    (cap) => survivesHorizon({ ...inputs, initialCapital: cap }),
    true
  );
  const minimumInitialCapitalRequired =
    minCapitalRaw !== null ? Number(minCapitalRaw.toFixed(2)) : 0;

  // 9. Demand drop % to unprofitable & cash depletion
  let demandDropToUnprofitablePct: number | null = null;
  if (
    breakEvenDailyDemand !== null &&
    inputs.expectedDailyOrders > 0 &&
    baseFin.monthlyOperatingProfit > 0
  ) {
    const dropPct =
      ((inputs.expectedDailyOrders - breakEvenDailyDemand) / inputs.expectedDailyOrders) * 100;
    demandDropToUnprofitablePct = Number(Math.max(0, dropPct).toFixed(1));
  }

  let demandDropToCashDepletionPct: number | null = null;
  if (
    cashSurvivalDailyDemand !== null &&
    inputs.expectedDailyOrders > 0 &&
    survivesHorizon(inputs)
  ) {
    const dropPct =
      ((inputs.expectedDailyOrders - cashSurvivalDailyDemand) / inputs.expectedDailyOrders) * 100;
    demandDropToCashDepletionPct = Number(Math.max(0, dropPct).toFixed(1));
  }

  // 10. Cost increase % (uniformly across variable & fixed) that makes monthly operating profit <= 0
  let costIncreaseToUnprofitablePct: number | null = null;
  if (baseFin.monthlyOperatingProfit > 0 && baseFin.monthlyTotalExpenses > 0) {
    const pct = (baseFin.monthlyOperatingProfit / baseFin.monthlyTotalExpenses) * 100;
    costIncreaseToUnprofitablePct = Number(Math.max(0, pct).toFixed(1));
  }

  const summaryStatements: string[] = [];

  if (breakEvenDailyDemand !== null) {
    summaryStatements.push(
      `If daily demand falls below ${Math.ceil(breakEvenDailyDemand)} orders/day, the business becomes operationally unprofitable under current pricing and cost assumptions.`
    );
  } else {
    summaryStatements.push(
      `Current selling price ($${inputs.sellingPrice.toFixed(2)}) is below variable cost ($${varCost.toFixed(2)}), preventing operating break-even at any demand level.`
    );
  }

  if (cashSurvivalDailyDemand !== null) {
    summaryStatements.push(
      `Cash survival across the ${inputs.simulationDurationMonths}-month horizon requires at least ${cashSurvivalDailyDemand} daily orders (distinct from operating break-even).`
    );
  } else {
    summaryStatements.push(
      `Under current capacity limits and initial capital, the business cannot sustain positive cash over ${inputs.simulationDurationMonths} months even at elevated demand.`
    );
  }

  if (minimumViableSellingPrice !== null) {
    summaryStatements.push(
      `Minimum viable selling price for operating break-even at ${baseFin.effectiveDailyDemand} daily orders is $${minimumViableSellingPrice.toFixed(2)}/unit.`
    );
  }

  if (costIncreaseToUnprofitablePct !== null) {
    summaryStatements.push(
      `Total operating costs can rise by at most ${costIncreaseToUnprofitablePct}% before baseline monthly operating profit turns negative.`
    );
  }

  return {
    breakEvenDailyDemand,
    cashSurvivalDailyDemand,
    investmentRecoveryDailyDemand,
    minimumViableSellingPrice,
    cashSurvivalSellingPrice,
    maximumAffordableVariableCost,
    maximumTolerableFixedExpenses,
    minimumInitialCapitalRequired,
    demandDropToUnprofitablePct,
    demandDropToCashDepletionPct,
    costIncreaseToUnprofitablePct,
    summaryStatements,
  };
}
