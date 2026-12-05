import type { BusinessInputs, FinancialMetrics, MonthlyFinancialPoint } from './types.ts';

export function sanitizeInputs(raw: Partial<BusinessInputs>): BusinessInputs {
  const num = (v: unknown, fallback: number, min = 0, max = 1e9): number => {
    const parsed = typeof v === 'number' ? v : Number(v);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.min(max, Math.max(min, parsed));
  };

  const iterationsRaw = Math.round(num(raw.iterations, 5000, 100, 50000));
  return {
    initialCapital: num(raw.initialCapital, 50000, 0),
    additionalFunding: num(raw.additionalFunding, 0, 0),
    emergencyReserve: num(raw.emergencyReserve, 0, 0),
    loanAmount: num(raw.loanAmount, 0, 0),

    sellingPrice: num(raw.sellingPrice, 35, 0),
    expectedDailyOrders: num(raw.expectedDailyOrders, 30, 0),
    monthlyGrowthRate: Math.min(1, Math.max(-0.5, typeof raw.monthlyGrowthRate === 'number' && Number.isFinite(raw.monthlyGrowthRate) ? raw.monthlyGrowthRate : 0.03)),
    averageOrderValue: num(raw.averageOrderValue, 35, 0),
    operatingDaysPerMonth: Math.round(num(raw.operatingDaysPerMonth, 26, 1, 31)),

    rawMaterialCost: num(raw.rawMaterialCost, 10, 0),
    packagingCost: num(raw.packagingCost, 2, 0),
    deliveryCost: num(raw.deliveryCost, 3, 0),
    paymentProcessingFee: num(raw.paymentProcessingFee, 1, 0),
    otherVariableCost: num(raw.otherVariableCost, 0.5, 0),

    monthlyRent: num(raw.monthlyRent, 3000, 0),
    employeeSalaries: num(raw.employeeSalaries, 6000, 0),
    utilities: num(raw.utilities, 500, 0),
    marketingExpenses: num(raw.marketingExpenses, 1500, 0),
    softwareSubscriptions: num(raw.softwareSubscriptions, 400, 0),
    otherFixedExpenses: num(raw.otherFixedExpenses, 500, 0),

    dailyProductionCapacity: num(raw.dailyProductionCapacity, 50, 0),
    availableEmployees: Math.round(num(raw.availableEmployees, 3, 0, 10000)),
    ordersPerEmployeePerDay: num(raw.ordersPerEmployeePerDay, 15, 0),
    inventoryUnitsAvailable: num(raw.inventoryUnitsAvailable, 300, 0),
    supplierLeadTimeDays: num(raw.supplierLeadTimeDays, 5, 0, 365),
    maxDeliveryCapacity: num(raw.maxDeliveryCapacity, 50, 0),
    operatingHoursPerDay: num(raw.operatingHoursPerDay, 9, 1, 24),

    simulationDurationMonths: Math.round(num(raw.simulationDurationMonths, 12, 1, 60)),
    iterations: iterationsRaw,
    demandVolatility: num(raw.demandVolatility, 0.2, 0, 1),
    costVolatility: num(raw.costVolatility, 0.1, 0, 1),
    priceVolatility: num(raw.priceVolatility, 0.05, 0, 0.8),
    growthVolatility: num(raw.growthVolatility, 0.02, 0, 0.5),
    randomSeed: Math.round(num(raw.randomSeed, 42026, 1, 2147483647)),
  };
}

export function getVariableCostPerUnit(inputs: BusinessInputs): number {
  return (
    inputs.rawMaterialCost +
    inputs.packagingCost +
    inputs.deliveryCost +
    inputs.paymentProcessingFee +
    inputs.otherVariableCost
  );
}

export function getMonthlyFixedExpenses(inputs: BusinessInputs): number {
  return (
    inputs.monthlyRent +
    inputs.employeeSalaries +
    inputs.utilities +
    inputs.marketingExpenses +
    inputs.softwareSubscriptions +
    inputs.otherFixedExpenses
  );
}

export function getEffectiveDailyCap(inputs: BusinessInputs): number {
  const employeeCap =
    inputs.availableEmployees > 0 && inputs.ordersPerEmployeePerDay > 0
      ? inputs.availableEmployees * inputs.ordersPerEmployeePerDay
      : Infinity;
  return Math.max(
    0,
    Math.min(inputs.dailyProductionCapacity, inputs.maxDeliveryCapacity, employeeCap)
  );
}

export function calculateFinancialMetrics(rawInputs: BusinessInputs): FinancialMetrics {
  const inputs = sanitizeInputs(rawInputs);

  const totalStartingCash =
    inputs.initialCapital + inputs.additionalFunding + inputs.loanAmount;
  const usableStartingCash = Math.max(0, totalStartingCash - inputs.emergencyReserve);

  const dailyCap = getEffectiveDailyCap(inputs);
  const unconstrainedDailyDemand = Math.max(0, inputs.expectedDailyOrders);
  const effectiveDailyDemand = Math.min(unconstrainedDailyDemand, dailyCap);
  const capacityLossOrdersPerDay = Math.max(0, unconstrainedDailyDemand - effectiveDailyDemand);

  const variableCostPerUnit = getVariableCostPerUnit(inputs);
  const monthlyFixedExpenses = getMonthlyFixedExpenses(inputs);

  const monthlyUnits = effectiveDailyDemand * inputs.operatingDaysPerMonth;
  const monthlyRevenue = monthlyUnits * inputs.sellingPrice;
  const monthlyVariableCost = monthlyUnits * variableCostPerUnit;
  const monthlyTotalExpenses = monthlyVariableCost + monthlyFixedExpenses;
  const monthlyOperatingProfit = monthlyRevenue - monthlyTotalExpenses;

  const contributionMarginPerUnit = inputs.sellingPrice - variableCostPerUnit;
  const contributionMarginRatio =
    inputs.sellingPrice > 0 ? contributionMarginPerUnit / inputs.sellingPrice : 0;
  const isUnitEconomicsViable = contributionMarginPerUnit > 0;

  const breakEvenMonthlyUnits =
    isUnitEconomicsViable
      ? monthlyFixedExpenses / contributionMarginPerUnit
      : null;

  const breakEvenDailyDemand =
    breakEvenMonthlyUnits !== null && inputs.operatingDaysPerMonth > 0
      ? breakEvenMonthlyUnits / inputs.operatingDaysPerMonth
      : null;

  const profitMarginPct =
    monthlyRevenue > 0 ? (monthlyOperatingProfit / monthlyRevenue) * 100 : 0;

  // Cash runway at Month-1 steady burn rate (excluding emergency reserve as operational buffer)
  const isCashFlowPositive = monthlyOperatingProfit >= 0;
  let cashRunwayMonths: number | null = null;
  if (!isCashFlowPositive) {
    const monthlyBurn = Math.abs(monthlyOperatingProfit);
    cashRunwayMonths = monthlyBurn > 0 ? usableStartingCash / monthlyBurn : 0;
  }

  // Deterministic multi-month cash trajectory with monthly growth and capacity limits
  const monthlyProjections: MonthlyFinancialPoint[] = [];
  let cashBalance = totalStartingCash;
  let cumulativeProfit = 0;
  let initialInvestmentRecoveryMonths: number | null = null;

  for (let m = 1; m <= inputs.simulationDurationMonths; m++) {
    const growthMultiplier = Math.pow(1 + inputs.monthlyGrowthRate, m - 1);
    const monthUnconstrainedDemand = unconstrainedDailyDemand * growthMultiplier;
    const monthEffectiveDemand = Math.min(monthUnconstrainedDemand, dailyCap);
    const monthUnits = monthEffectiveDemand * inputs.operatingDaysPerMonth;

    const rev = monthUnits * inputs.sellingPrice;
    const varCost = monthUnits * variableCostPerUnit;
    const opProfit = rev - varCost - monthlyFixedExpenses;

    cumulativeProfit += opProfit;
    cashBalance += opProfit;

    const recovered =
      inputs.initialCapital > 0 ? cumulativeProfit >= inputs.initialCapital : cumulativeProfit > 0;
    if (recovered && initialInvestmentRecoveryMonths === null) {
      initialInvestmentRecoveryMonths = m;
    }

    monthlyProjections.push({
      month: m,
      unconstrainedDailyDemand: Number(monthUnconstrainedDemand.toFixed(2)),
      effectiveDailyDemand: Number(monthEffectiveDemand.toFixed(2)),
      monthlyUnitsSold: Number(monthUnits.toFixed(1)),
      monthlyRevenue: Number(rev.toFixed(2)),
      monthlyVariableCost: Number(varCost.toFixed(2)),
      monthlyFixedExpenses: Number(monthlyFixedExpenses.toFixed(2)),
      monthlyOperatingProfit: Number(opProfit.toFixed(2)),
      cumulativeProfit: Number(cumulativeProfit.toFixed(2)),
      cashBalance: Number(cashBalance.toFixed(2)),
      initialCapitalRecovered: recovered,
    });
  }

  const endingCashBalance =
    monthlyProjections.length > 0
      ? monthlyProjections[monthlyProjections.length - 1].cashBalance
      : totalStartingCash;

  return {
    totalStartingCash: Number(totalStartingCash.toFixed(2)),
    usableStartingCash: Number(usableStartingCash.toFixed(2)),
    emergencyReserve: Number(inputs.emergencyReserve.toFixed(2)),
    unconstrainedDailyDemand: Number(unconstrainedDailyDemand.toFixed(2)),
    effectiveDailyDemand: Number(effectiveDailyDemand.toFixed(2)),
    capacityLossOrdersPerDay: Number(capacityLossOrdersPerDay.toFixed(2)),
    monthlyRevenue: Number(monthlyRevenue.toFixed(2)),
    variableCostPerUnit: Number(variableCostPerUnit.toFixed(2)),
    monthlyVariableCost: Number(monthlyVariableCost.toFixed(2)),
    monthlyFixedExpenses: Number(monthlyFixedExpenses.toFixed(2)),
    monthlyTotalExpenses: Number(monthlyTotalExpenses.toFixed(2)),
    monthlyOperatingProfit: Number(monthlyOperatingProfit.toFixed(2)),
    profitMarginPct: Number(profitMarginPct.toFixed(2)),
    contributionMarginPerUnit: Number(contributionMarginPerUnit.toFixed(2)),
    contributionMarginRatio: Number(contributionMarginRatio.toFixed(4)),
    isUnitEconomicsViable,
    breakEvenMonthlyUnits:
      breakEvenMonthlyUnits !== null ? Number(breakEvenMonthlyUnits.toFixed(2)) : null,
    breakEvenDailyDemand:
      breakEvenDailyDemand !== null ? Number(breakEvenDailyDemand.toFixed(2)) : null,
    initialInvestmentRecoveryMonths,
    isCashFlowPositive,
    cashRunwayMonths:
      cashRunwayMonths !== null ? Number(cashRunwayMonths.toFixed(2)) : null,
    endingCashBalance: Number(endingCashBalance.toFixed(2)),
    monthlyProjections,
  };
}
