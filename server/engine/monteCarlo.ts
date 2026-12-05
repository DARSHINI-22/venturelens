import {
  getEffectiveDailyCap,
  getMonthlyFixedExpenses,
  getVariableCostPerUnit,
  sanitizeInputs,
} from './financials.ts';
import type {
  BusinessInputs,
  DistributionBin,
  FanChartPoint,
  MonteCarloResult,
} from './types.ts';

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleStandardNormal(rng: () => number): number {
  const u1 = Math.max(1e-12, rng());
  const u2 = rng();
  return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  const weight = idx - lo;
  return sorted[lo] * (1 - weight) + sorted[hi] * weight;
}

function buildHistogram(values: number[], binCount = 10, currency = true): DistributionBin[] {
  if (values.length === 0) return [];
  let minVal = Infinity;
  let maxVal = -Infinity;
  for (const v of values) {
    if (v < minVal) minVal = v;
    if (v > maxVal) maxVal = v;
  }

  if (Math.abs(maxVal - minVal) < 1e-6) {
    return [
      {
        label: currency ? `$${Math.round(minVal).toLocaleString()}` : `${minVal.toFixed(1)}`,
        min: minVal,
        max: maxVal,
        count: values.length,
        pct: 100,
      },
    ];
  }

  const step = (maxVal - minVal) / binCount;
  const counts = new Array<number>(binCount).fill(0);
  for (const v of values) {
    const idx = Math.min(binCount - 1, Math.max(0, Math.floor((v - minVal) / step)));
    counts[idx]++;
  }

  const formatCompact = (n: number): string => {
    const sign = n < 0 ? '-' : '';
    const abs = Math.abs(n);
    if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
    if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(1)}k`;
    return `${sign}$${Math.round(abs)}`;
  };

  return counts.map((count, i) => {
    const bMin = minVal + i * step;
    const bMax = bMin + step;
    return {
      label: currency ? `${formatCompact(bMin)}` : `${bMin.toFixed(1)}`,
      min: Number(bMin.toFixed(2)),
      max: Number(bMax.toFixed(2)),
      count,
      pct: Number(((count / values.length) * 100).toFixed(2)),
    };
  });
}

export function runMonteCarloSimulation(
  rawInputs: BusinessInputs,
  overrideIterations?: number
): MonteCarloResult {
  const inputs = sanitizeInputs(rawInputs);
  const iterations = Math.min(25000, Math.max(100, overrideIterations ?? inputs.iterations));
  const duration = inputs.simulationDurationMonths;
  const rng = createSeededRng(inputs.randomSeed);

  const baseVarCost = getVariableCostPerUnit(inputs);
  const baseFixedCost = getMonthlyFixedExpenses(inputs);
  const totalStartingCash =
    inputs.initialCapital + inputs.additionalFunding + inputs.loanAmount;
  const dailyCap = getEffectiveDailyCap(inputs);

  // Operational disruption probability derived from inventory days vs supplier lead time
  const dailyNeed = Math.max(0.1, inputs.expectedDailyOrders);
  const inventoryDays = inputs.inventoryUnitsAvailable / dailyNeed;
  const leadTimeGap = Math.max(0, inputs.supplierLeadTimeDays - inventoryDays);
  const monthlyDisruptionProb = Math.min(0.35, leadTimeGap > 0 ? 0.04 + leadTimeGap * 0.03 : 0.02);

  const avgMonthlyRevenues = new Float64Array(iterations);
  const avgMonthlyProfits = new Float64Array(iterations);
  const endingCashValues = new Float64Array(iterations);
  const runwayValues = new Float64Array(iterations);

  // Store monthly cash snapshots for percentile fan charts
  const cashByMonth: number[][] = Array.from({ length: duration }, () => new Array(iterations));
  const survivedByMonth = new Int32Array(duration);

  let totalSimulatedMonths = 0;
  let negativeProfitMonths = 0;
  let overallLossIterations = 0;
  let cashDepletionIterations = 0;
  let recoveredCapitalIterations = 0;
  const recoveryMonths: number[] = [];

  for (let iter = 0; iter < iterations; iter++) {
    let cash = totalStartingCash;
    let depleted = cash <= 0;
    let depletionMonth = depleted ? 0 : duration;
    let cumulativeProfit = 0;
    let sumRevenue = 0;
    let sumProfit = 0;
    let recovered = false;

    // Iteration-level persistent market regime shock (mean-zero)
    const regimeDemandFactor = sampleStandardNormal(rng) * (inputs.demandVolatility * 0.45);
    const iterGrowthRate =
      inputs.monthlyGrowthRate + sampleStandardNormal(rng) * inputs.growthVolatility;

    let currentDemandBase = inputs.expectedDailyOrders;

    for (let m = 0; m < duration; m++) {
      if (m > 0) {
        currentDemandBase = Math.max(0, currentDemandBase * (1 + iterGrowthRate));
      }

      // Correlated shocks:
      // zMkt drives marketing effectiveness & correlated demand
      // zDem is idiosyncratic demand noise
      // zCost drives supplier/inflation shock on both variable and fixed utilities/marketing
      // zPrice drives price noise; positive price shock slightly dampens demand (-0.25 elasticity)
      const zMkt = sampleStandardNormal(rng);
      const zDem = sampleStandardNormal(rng);
      const zCost = sampleStandardNormal(rng);
      const zPrice = sampleStandardNormal(rng);

      const marketingShock = zMkt * 0.08; // +/- 8% marketing spend variation
      const effectiveMarketing = Math.max(0, inputs.marketingExpenses * (1 + marketingShock));

      const priceFactor = Math.max(0.5, 1 + zPrice * inputs.priceVolatility);
      const effectivePrice = inputs.sellingPrice * priceFactor;

      // Demand correlates positively with marketing shock (rho ~ 0.45) and negatively with price spikes
      const demandNoise =
        0.45 * zMkt +
        Math.sqrt(1 - 0.45 * 0.45) * zDem;
      const demandMultiplier = Math.max(
        0,
        1 + regimeDemandFactor + demandNoise * inputs.demandVolatility - (priceFactor - 1) * 0.35
      );

      let simulatedDailyDemand = currentDemandBase * demandMultiplier;

      // Operational disruption event reduces effective capacity temporarily (15% - 35% hit)
      let effectiveDailyCap = dailyCap;
      if (rng() < monthlyDisruptionProb) {
        const severity = 0.15 + rng() * 0.2;
        effectiveDailyCap = dailyCap * (1 - severity);
      }

      const fulfilledDailyDemand = Math.min(simulatedDailyDemand, effectiveDailyCap);
      const monthlyUnits = fulfilledDailyDemand * inputs.operatingDaysPerMonth;

      // Correlated variable cost shock
      const costFactor = Math.max(0.5, 1 + zCost * inputs.costVolatility);
      const effectiveVarCost = baseVarCost * costFactor;

      // Fixed cost incorporates marketing shock + mild utility/overhead drift
      const fixedNoise = zCost * (inputs.costVolatility * 0.25);
      const effectiveFixedCost =
        Math.max(0, baseFixedCost - inputs.marketingExpenses + effectiveMarketing) *
        Math.max(0.75, 1 + fixedNoise);

      const monthRev = monthlyUnits * effectivePrice;
      const monthVar = monthlyUnits * effectiveVarCost;
      const monthProfit = monthRev - monthVar - effectiveFixedCost;

      totalSimulatedMonths++;
      if (monthProfit < 0) negativeProfitMonths++;

      sumRevenue += monthRev;
      sumProfit += monthProfit;
      cumulativeProfit += monthProfit;
      cash += monthProfit;

      if (!depleted && cash <= 0) {
        depleted = true;
        depletionMonth = m + 1;
      }

      if (!recovered && inputs.initialCapital > 0 && cumulativeProfit >= inputs.initialCapital) {
        recovered = true;
        recoveryMonths.push(m + 1);
      } else if (!recovered && inputs.initialCapital === 0 && cumulativeProfit > 0) {
        recovered = true;
        recoveryMonths.push(m + 1);
      }

      if (!depleted) {
        survivedByMonth[m]++;
      }

      cashByMonth[m][iter] = cash;
    }

    avgMonthlyRevenues[iter] = sumRevenue / duration;
    avgMonthlyProfits[iter] = sumProfit / duration;
    endingCashValues[iter] = cash;
    runwayValues[iter] = depleted ? depletionMonth : duration;

    if (cumulativeProfit < 0) overallLossIterations++;
    if (depleted) cashDepletionIterations++;
    if (recovered) recoveredCapitalIterations++;
  }

  const revArr = Array.from(avgMonthlyRevenues).sort((a, b) => a - b);
  const profArr = Array.from(avgMonthlyProfits).sort((a, b) => a - b);
  const cashArr = Array.from(endingCashValues).sort((a, b) => a - b);
  const runArr = Array.from(runwayValues).sort((a, b) => a - b);
  recoveryMonths.sort((a, b) => a - b);

  const mean = (arr: number[]) => arr.reduce((acc, v) => acc + v, 0) / Math.max(1, arr.length);

  const monthlyCashFanChart: FanChartPoint[] = cashByMonth.map((vals, idx) => {
    const sorted = vals.slice().sort((a, b) => a - b);
    return {
      month: idx + 1,
      p10: Number(percentile(sorted, 10).toFixed(2)),
      p25: Number(percentile(sorted, 25).toFixed(2)),
      p50: Number(percentile(sorted, 50).toFixed(2)),
      p75: Number(percentile(sorted, 75).toFixed(2)),
      p90: Number(percentile(sorted, 90).toFixed(2)),
      survivalPct: Number(((survivedByMonth[idx] / iterations) * 100).toFixed(2)),
    };
  });

  // Runway distribution buckets
  const q1 = Math.max(1, Math.round(duration * 0.25));
  const q2 = Math.max(q1 + 1, Math.round(duration * 0.5));
  const q3 = Math.max(q2 + 1, Math.round(duration * 0.75));
  const runwayBuckets = [
    { bucket: `0-${q1}m`, min: 0, max: q1, count: 0 },
    { bucket: `${q1 + 1}-${q2}m`, min: q1 + 1, max: q2, count: 0 },
    { bucket: `${q2 + 1}-${q3}m`, min: q2 + 1, max: q3, count: 0 },
    { bucket: `${q3 + 1}-${duration - 1}m`, min: q3 + 1, max: duration - 1, count: 0 },
    { bucket: `Survived ${duration}m+`, min: duration, max: Infinity, count: 0 },
  ];

  for (const r of runArr) {
    for (const b of runwayBuckets) {
      if (r >= b.min && r <= b.max) {
        b.count++;
        break;
      }
    }
  }

  const probabilityOfCashDepletion = Number(((cashDepletionIterations / iterations) * 100).toFixed(2));
  const survivalProbability = Number((100 - probabilityOfCashDepletion).toFixed(2));

  return {
    iterations,
    durationMonths: duration,
    seed: inputs.randomSeed,
    distributionNotes: [
      `Normal demand shocks (σ = ${(inputs.demandVolatility * 100).toFixed(0)}%) correlated with marketing variance (ρ = 0.45) and mild price elasticity (-0.35).`,
      `Supplier/cost inflation shocks (σ = ${(inputs.costVolatility * 100).toFixed(0)}%) applied jointly across unit costs and variable overhead.`,
      `Operational disruption probability (${(monthlyDisruptionProb * 100).toFixed(1)}%/mo) derived from inventory cover vs. ${inputs.supplierLeadTimeDays}-day supplier lead time.`,
      `Production (${inputs.dailyProductionCapacity}/day) and delivery (${inputs.maxDeliveryCapacity}/day) caps strictly enforced per month.`,
    ],
    averageMonthlyRevenue: Number(mean(revArr).toFixed(2)),
    medianMonthlyRevenue: Number(percentile(revArr, 50).toFixed(2)),
    averageMonthlyProfit: Number(mean(profArr).toFixed(2)),
    medianMonthlyProfit: Number(percentile(profArr, 50).toFixed(2)),
    probabilityOfNegativeMonthlyProfit: Number(
      ((negativeProfitMonths / Math.max(1, totalSimulatedMonths)) * 100).toFixed(2)
    ),
    probabilityOfOverallLoss: Number(((overallLossIterations / iterations) * 100).toFixed(2)),
    probabilityOfCashDepletion,
    survivalProbability,
    averageEndingCash: Number(mean(cashArr).toFixed(2)),
    medianEndingCash: Number(percentile(cashArr, 50).toFixed(2)),
    p10EndingCash: Number(percentile(cashArr, 10).toFixed(2)),
    p90EndingCash: Number(percentile(cashArr, 90).toFixed(2)),
    expectedRunwayMonths: Number(mean(runArr).toFixed(2)),
    medianRunwayMonths: Number(percentile(runArr, 50).toFixed(2)),
    investmentRecoveryProbability: Number(((recoveredCapitalIterations / iterations) * 100).toFixed(2)),
    medianRecoveryMonth:
      recoveryMonths.length > 0 ? Math.round(percentile(recoveryMonths, 50)) : null,
    revenueDistribution: buildHistogram(revArr, 10, true),
    profitDistribution: buildHistogram(profArr, 10, true),
    endingCashDistribution: buildHistogram(cashArr, 10, true),
    runwayDistribution: runwayBuckets.map((b) => ({
      bucket: b.bucket,
      count: b.count,
      pct: Number(((b.count / iterations) * 100).toFixed(2)),
    })),
    monthlyCashFanChart,
  };
}
