import assert from 'node:assert/strict';
import test from 'node:test';
import { detectOperationalBottlenecks } from '../engine/bottlenecks.ts';
import { DEFAULT_BUSINESS_INPUTS } from '../engine/defaults.ts';
import { computeFailurePoints } from '../engine/failurePoints.ts';
import { calculateFinancialMetrics } from '../engine/financials.ts';
import { runMonteCarloSimulation } from '../engine/monteCarlo.ts';
import { evaluateDecisionOptions } from '../engine/optimizer.ts';
import { generateScenarioComparison } from '../engine/scenarios.ts';
import { evaluateSurvival } from '../engine/survival.ts';

test('1. Profitable business calculates positive margin, break-even, and strong survival', () => {
  const inputs = {
    ...DEFAULT_BUSINESS_INPUTS,
    initialCapital: 90000,
    sellingPrice: 50,
    expectedDailyOrders: 40,
    rawMaterialCost: 12,
    packagingCost: 2,
    deliveryCost: 3,
    paymentProcessingFee: 1.5,
    otherVariableCost: 0.5,
    monthlyRent: 3000,
    employeeSalaries: 5000,
    utilities: 500,
    marketingExpenses: 1500,
    softwareSubscriptions: 400,
    otherFixedExpenses: 600,
    dailyProductionCapacity: 80,
    maxDeliveryCapacity: 80,
    availableEmployees: 5,
    ordersPerEmployeePerDay: 20,
    iterations: 1000,
  };

  const fin = calculateFinancialMetrics(inputs);
  assert.equal(fin.variableCostPerUnit, 19);
  assert.equal(fin.contributionMarginPerUnit, 31);
  assert.equal(fin.monthlyFixedExpenses, 11000);
  assert.ok(fin.monthlyOperatingProfit > 0);
  assert.equal(fin.isCashFlowPositive, true);
  assert.equal(fin.cashRunwayMonths, null);

  const mc = runMonteCarloSimulation(inputs, 1000);
  assert.ok(mc.survivalProbability >= 85);

  const surv = evaluateSurvival(inputs, fin, mc);
  assert.equal(surv.classification, 'Strong Survival Outlook');
});

test('2. Unprofitable business tracks negative operating profit and finite cash runway', () => {
  const inputs = {
    ...DEFAULT_BUSINESS_INPUTS,
    initialCapital: 30000,
    additionalFunding: 0,
    emergencyReserve: 0,
    sellingPrice: 25,
    expectedDailyOrders: 15,
    monthlyGrowthRate: 0,
    rawMaterialCost: 12,
    packagingCost: 2,
    deliveryCost: 3,
    paymentProcessingFee: 1,
    otherVariableCost: 1,
    monthlyRent: 4000,
    employeeSalaries: 6000,
    utilities: 500,
    marketingExpenses: 1500,
    softwareSubscriptions: 300,
    otherFixedExpenses: 700,
    iterations: 1000,
  };

  const fin = calculateFinancialMetrics(inputs);
  assert.ok(fin.monthlyOperatingProfit < 0);
  assert.equal(fin.isCashFlowPositive, false);
  assert.ok(fin.cashRunwayMonths !== null && fin.cashRunwayMonths < 6);

  const mc = runMonteCarloSimulation(inputs, 1000);
  assert.ok(mc.probabilityOfCashDepletion > 50);
  assert.ok(mc.probabilityOfNegativeMonthlyProfit > 80);
});

test('3. Zero demand safely handles zero revenue without NaN/Infinity', () => {
  const inputs = {
    ...DEFAULT_BUSINESS_INPUTS,
    initialCapital: 24000,
    additionalFunding: 0,
    emergencyReserve: 0,
    expectedDailyOrders: 0,
    monthlyRent: 2000,
    employeeSalaries: 2000,
    utilities: 0,
    marketingExpenses: 0,
    softwareSubscriptions: 0,
    otherFixedExpenses: 0,
    operatingDaysPerMonth: 25,
    iterations: 1000,
  };

  const fin = calculateFinancialMetrics(inputs);
  assert.equal(fin.monthlyRevenue, 0);
  assert.equal(fin.monthlyVariableCost, 0);
  assert.equal(fin.profitMarginPct, 0);
  assert.equal(fin.monthlyOperatingProfit, -4000);
  assert.equal(fin.cashRunwayMonths, 6);
  assert.ok(Number.isFinite(fin.endingCashBalance));
});

test('4. Very low demand triggers High or Critical survival risk and identifies break-even gap', () => {
  const inputs = {
    ...DEFAULT_BUSINESS_INPUTS,
    initialCapital: 20000,
    additionalFunding: 0,
    emergencyReserve: 0,
    expectedDailyOrders: 3,
    monthlyGrowthRate: 0,
    iterations: 1000,
  };

  const fin = calculateFinancialMetrics(inputs);
  const mc = runMonteCarloSimulation(inputs, 1000);
  const surv = evaluateSurvival(inputs, fin, mc);

  assert.ok(fin.breakEvenDailyDemand !== null && fin.breakEvenDailyDemand > 3);
  assert.ok(
    surv.classification === 'Critical Survival Risk' || surv.classification === 'High Risk'
  );
});

test('5. Selling price below variable cost flags unviable unit economics and null break-even', () => {
  const inputs = {
    ...DEFAULT_BUSINESS_INPUTS,
    sellingPrice: 12,
    rawMaterialCost: 10,
    packagingCost: 3,
    deliveryCost: 4,
    paymentProcessingFee: 1,
    otherVariableCost: 0,
    iterations: 1000,
  };

  const fin = calculateFinancialMetrics(inputs);
  assert.equal(fin.isUnitEconomicsViable, false);
  assert.ok(fin.contributionMarginPerUnit < 0);
  assert.equal(fin.breakEvenMonthlyUnits, null);
  assert.equal(fin.breakEvenDailyDemand, null);

  const mc = runMonteCarloSimulation(inputs, 1000);
  const surv = evaluateSurvival(inputs, fin, mc);
  assert.equal(surv.classification, 'Critical Survival Risk');
});

test('6. High fixed expenses raises break-even demand and lowers tolerable fixed cost margin', () => {
  const inputs = {
    ...DEFAULT_BUSINESS_INPUTS,
    monthlyRent: 15000,
    employeeSalaries: 25000,
    expectedDailyOrders: 30,
    iterations: 1000,
  };

  const fin = calculateFinancialMetrics(inputs);
  const fp = computeFailurePoints(inputs);

  assert.ok(fin.monthlyFixedExpenses > 40000);
  assert.ok(fin.monthlyOperatingProfit < 0);
  assert.ok(fp.maximumTolerableFixedExpenses !== null);
  assert.ok(fp.maximumTolerableFixedExpenses < fin.monthlyFixedExpenses);
});

test('7. Insufficient initial capital produces high depletion probability despite positive unit margin', () => {
  const inputs = {
    ...DEFAULT_BUSINESS_INPUTS,
    initialCapital: 3000,
    additionalFunding: 0,
    emergencyReserve: 0,
    expectedDailyOrders: 12,
    monthlyGrowthRate: 0.02,
    iterations: 1000,
  };

  const fin = calculateFinancialMetrics(inputs);
  const mc = runMonteCarloSimulation(inputs, 1000);
  const fp = computeFailurePoints(inputs);

  assert.ok(fin.cashRunwayMonths !== null && fin.cashRunwayMonths < 2);
  assert.ok(mc.probabilityOfCashDepletion > 80);
  assert.ok(fp.minimumInitialCapitalRequired > inputs.initialCapital);
});

test('8. High demand exceeding production capacity caps revenue and triggers Bottleneck Detector', () => {
  const inputs = {
    ...DEFAULT_BUSINESS_INPUTS,
    expectedDailyOrders: 90,
    dailyProductionCapacity: 40,
    maxDeliveryCapacity: 70,
    availableEmployees: 4,
    ordersPerEmployeePerDay: 20,
    iterations: 1000,
  };

  const fin = calculateFinancialMetrics(inputs);
  const bottlenecks = detectOperationalBottlenecks(inputs);

  assert.equal(fin.effectiveDailyDemand, 40);
  assert.equal(fin.capacityLossOrdersPerDay, 50);
  assert.ok(bottlenecks.mostRestrictiveBottleneck !== null);
  assert.equal(bottlenecks.mostRestrictiveBottleneck?.id, 'production-capacity');
  assert.ok(bottlenecks.monthlyLostRevenue > 0);
});

test('9. Increasing variable costs reduces contribution margin, profit, and survival probability', () => {
  const lowCost = { ...DEFAULT_BUSINESS_INPUTS, rawMaterialCost: 8, iterations: 1000 };
  const highCost = { ...DEFAULT_BUSINESS_INPUTS, rawMaterialCost: 22, iterations: 1000 };

  const finLow = calculateFinancialMetrics(lowCost);
  const finHigh = calculateFinancialMetrics(highCost);
  const mcLow = runMonteCarloSimulation(lowCost, 1000);
  const mcHigh = runMonteCarloSimulation(highCost, 1000);

  assert.ok(finHigh.contributionMarginPerUnit < finLow.contributionMarginPerUnit);
  assert.ok(finHigh.monthlyOperatingProfit < finLow.monthlyOperatingProfit);
  assert.ok(mcHigh.survivalProbability <= mcLow.survivalProbability);
});

test('10. Decreasing customer demand reduces revenue and moves scenarios consistently', () => {
  const base = { ...DEFAULT_BUSINESS_INPUTS, expectedDailyOrders: 35, iterations: 1000 };
  const lowDemand = { ...DEFAULT_BUSINESS_INPUTS, expectedDailyOrders: 18, iterations: 1000 };

  const finBase = calculateFinancialMetrics(base);
  const finLow = calculateFinancialMetrics(lowDemand);
  assert.ok(finLow.monthlyRevenue < finBase.monthlyRevenue);

  const scenarios = generateScenarioComparison(base);
  assert.ok(
    scenarios.optimistic.financials.monthlyOperatingProfit >=
      scenarios.baseline.financials.monthlyOperatingProfit
  );
  assert.ok(
    scenarios.baseline.financials.monthlyOperatingProfit >=
      scenarios.pessimistic.financials.monthlyOperatingProfit
  );
});

test('11. Seeded Monte Carlo simulations are 100% reproducible and Decision Optimizer ranks impacts', () => {
  const inputs = { ...DEFAULT_BUSINESS_INPUTS, randomSeed: 99123, iterations: 1000 };
  const run1 = runMonteCarloSimulation(inputs, 1000);
  const run2 = runMonteCarloSimulation(inputs, 1000);

  assert.equal(run1.survivalProbability, run2.survivalProbability);
  assert.equal(run1.medianEndingCash, run2.medianEndingCash);

  const decisions = evaluateDecisionOptions(inputs, undefined, 'survival');
  assert.ok(decisions.length >= 5);
  assert.ok(decisions[0].survivalDelta >= decisions[decisions.length - 1].survivalDelta);
});
