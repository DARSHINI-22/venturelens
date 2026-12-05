import { calculateFinancialMetrics, sanitizeInputs } from './financials.ts';
import { runMonteCarloSimulation } from './monteCarlo.ts';
import type { BusinessInputs, DecisionOptionInput, DecisionOptionResult } from './types.ts';

export const PRESET_DECISION_OPTIONS: DecisionOptionInput[] = [
  {
    id: 'price-up-10',
    label: 'Increase Selling Price by 10%',
    category: 'Pricing',
    changesSummary: 'Selling price +10%, assuming mild -3% demand elasticity.',
    apply: (inp) => ({
      ...inp,
      sellingPrice: Number((inp.sellingPrice * 1.1).toFixed(2)),
      expectedDailyOrders: Number((inp.expectedDailyOrders * 0.97).toFixed(2)),
    }),
  },
  {
    id: 'var-cost-down-15',
    label: 'Reduce Variable Cost by 15%',
    category: 'Cost Reduction',
    changesSummary: 'Raw material, packaging, and delivery costs reduced by 15% via supplier negotiation.',
    apply: (inp) => ({
      ...inp,
      rawMaterialCost: Number((inp.rawMaterialCost * 0.85).toFixed(2)),
      packagingCost: Number((inp.packagingCost * 0.85).toFixed(2)),
      deliveryCost: Number((inp.deliveryCost * 0.85).toFixed(2)),
    }),
  },
  {
    id: 'demand-up-20',
    label: 'Increase Daily Demand by 20%',
    category: 'Demand Growth',
    changesSummary: 'Expected daily orders +20% with +10% marketing budget.',
    apply: (inp) => ({
      ...inp,
      expectedDailyOrders: Number((inp.expectedDailyOrders * 1.2).toFixed(2)),
      marketingExpenses: Number((inp.marketingExpenses * 1.1).toFixed(2)),
    }),
  },
  {
    id: 'marketing-down-5',
    label: 'Trim Marketing Budget by 5%',
    category: 'Cost Reduction',
    changesSummary: 'Marketing expenses -5% (minimal demand impact).',
    apply: (inp) => ({
      ...inp,
      marketingExpenses: Number((inp.marketingExpenses * 0.95).toFixed(2)),
    }),
  },
  {
    id: 'rent-down-20',
    label: 'Renegotiate Rent Down 20%',
    category: 'Cost Reduction',
    changesSummary: 'Monthly facility rent reduced by 20%.',
    apply: (inp) => ({
      ...inp,
      monthlyRent: Number((inp.monthlyRent * 0.8).toFixed(2)),
    }),
  },
  {
    id: 'capital-up-25k',
    label: 'Add $25,000 Initial Capital Buffer',
    category: 'Capital',
    changesSummary: 'Initial capital increased by $25,000 to extend runway.',
    apply: (inp) => ({
      ...inp,
      initialCapital: inp.initialCapital + 25000,
    }),
  },
  {
    id: 'capacity-up-35',
    label: 'Expand Production & Delivery Capacity +35%',
    category: 'Operations',
    changesSummary: 'Daily production and delivery capacity raised by 35%.',
    apply: (inp) => ({
      ...inp,
      dailyProductionCapacity: Math.ceil(inp.dailyProductionCapacity * 1.35),
      maxDeliveryCapacity: Math.ceil(inp.maxDeliveryCapacity * 1.35),
    }),
  },
];

export function evaluateDecisionOptions(
  rawInputs: BusinessInputs,
  customOption?: {
    label: string;
    priceDeltaPct: number;
    demandDeltaPct: number;
    varCostDeltaPct: number;
    fixedCostDeltaPct: number;
    capitalDelta: number;
    capacityDeltaPct: number;
  },
  objective: 'survival' | 'profit' | 'runway' = 'survival'
): DecisionOptionResult[] {
  const base = sanitizeInputs(rawInputs);
  const evalIterations = Math.min(2500, Math.max(1000, base.iterations));

  const baseFin = calculateFinancialMetrics(base);
  const baseMc = runMonteCarloSimulation(base, evalIterations);

  const options = [...PRESET_DECISION_OPTIONS];
  if (customOption && customOption.label.trim().length > 0) {
    options.push({
      id: 'custom-decision',
      label: customOption.label.trim(),
      category: 'Custom',
      changesSummary: `Price ${customOption.priceDeltaPct >= 0 ? '+' : ''}${customOption.priceDeltaPct}%, Demand ${customOption.demandDeltaPct >= 0 ? '+' : ''}${customOption.demandDeltaPct}%, Var Cost ${customOption.varCostDeltaPct >= 0 ? '+' : ''}${customOption.varCostDeltaPct}%, Fixed ${customOption.fixedCostDeltaPct >= 0 ? '+' : ''}${customOption.fixedCostDeltaPct}%, Capital ${customOption.capitalDelta >= 0 ? '+' : ''}$${customOption.capitalDelta}`,
      apply: (inp) => ({
        ...inp,
        sellingPrice: Number((inp.sellingPrice * (1 + customOption.priceDeltaPct / 100)).toFixed(2)),
        expectedDailyOrders: Number(
          Math.max(0, inp.expectedDailyOrders * (1 + customOption.demandDeltaPct / 100)).toFixed(2)
        ),
        rawMaterialCost: Number(
          Math.max(0, inp.rawMaterialCost * (1 + customOption.varCostDeltaPct / 100)).toFixed(2)
        ),
        packagingCost: Number(
          Math.max(0, inp.packagingCost * (1 + customOption.varCostDeltaPct / 100)).toFixed(2)
        ),
        deliveryCost: Number(
          Math.max(0, inp.deliveryCost * (1 + customOption.varCostDeltaPct / 100)).toFixed(2)
        ),
        monthlyRent: Number(
          Math.max(0, inp.monthlyRent * (1 + customOption.fixedCostDeltaPct / 100)).toFixed(2)
        ),
        employeeSalaries: Number(
          Math.max(0, inp.employeeSalaries * (1 + customOption.fixedCostDeltaPct / 100)).toFixed(2)
        ),
        marketingExpenses: Number(
          Math.max(0, inp.marketingExpenses * (1 + customOption.fixedCostDeltaPct / 100)).toFixed(2)
        ),
        initialCapital: Math.max(0, inp.initialCapital + customOption.capitalDelta),
        dailyProductionCapacity: Math.max(
          0,
          Math.ceil(inp.dailyProductionCapacity * (1 + customOption.capacityDeltaPct / 100))
        ),
        maxDeliveryCapacity: Math.max(
          0,
          Math.ceil(inp.maxDeliveryCapacity * (1 + customOption.capacityDeltaPct / 100))
        ),
      }),
    });
  }

  const results: DecisionOptionResult[] = options.map((opt) => {
    const modified = sanitizeInputs(opt.apply(base));
    const modFin = calculateFinancialMetrics(modified);
    const modMc = runMonteCarloSimulation(modified, evalIterations);

    return {
      id: opt.id,
      label: opt.label,
      category: opt.category,
      changesSummary: opt.changesSummary,
      baselineSurvival: baseMc.survivalProbability,
      newSurvival: modMc.survivalProbability,
      survivalDelta: Number((modMc.survivalProbability - baseMc.survivalProbability).toFixed(2)),
      baselineProfit: baseFin.monthlyOperatingProfit,
      newProfit: modFin.monthlyOperatingProfit,
      profitDelta: Number((modFin.monthlyOperatingProfit - baseFin.monthlyOperatingProfit).toFixed(2)),
      baselineRunway: baseMc.expectedRunwayMonths,
      newRunway: modMc.expectedRunwayMonths,
      runwayDelta: Number((modMc.expectedRunwayMonths - baseMc.expectedRunwayMonths).toFixed(2)),
      baselineLossProb: baseMc.probabilityOfNegativeMonthlyProfit,
      newLossProb: modMc.probabilityOfNegativeMonthlyProfit,
      lossProbDelta: Number(
        (modMc.probabilityOfNegativeMonthlyProfit - baseMc.probabilityOfNegativeMonthlyProfit).toFixed(2)
      ),
      baselineEndingCash: baseMc.medianEndingCash,
      newEndingCash: modMc.medianEndingCash,
      endingCashDelta: Number((modMc.medianEndingCash - baseMc.medianEndingCash).toFixed(2)),
    };
  });

  results.sort((a, b) => {
    if (objective === 'profit') return b.profitDelta - a.profitDelta;
    if (objective === 'runway') return b.runwayDelta - a.runwayDelta || b.endingCashDelta - a.endingCashDelta;
    return b.survivalDelta - a.survivalDelta || b.profitDelta - a.profitDelta;
  });

  return results;
}
