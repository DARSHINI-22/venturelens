import { getEffectiveDailyCap, sanitizeInputs } from './financials.ts';
import type { BottleneckReport, BusinessInputs, OperationalBottleneck } from './types.ts';

export function detectOperationalBottlenecks(rawInputs: BusinessInputs): BottleneckReport {
  const inputs = sanitizeInputs(rawInputs);
  const bottlenecks: OperationalBottleneck[] = [];

  const demand = Math.max(0, inputs.expectedDailyOrders);
  const effectiveDailyCap = getEffectiveDailyCap(inputs);
  const unmetDailyOrders = Math.max(0, demand - effectiveDailyCap);
  const monthlyLostRevenue = Number(
    (unmetDailyOrders * inputs.operatingDaysPerMonth * inputs.sellingPrice).toFixed(2)
  );
  const capacityUtilizationPct =
    effectiveDailyCap > 0 && Number.isFinite(effectiveDailyCap)
      ? Number(Math.min(100, (demand / effectiveDailyCap) * 100).toFixed(1))
      : demand > 0
      ? 100
      : 0;

  // Projected demand at end of horizon to detect looming bottlenecks
  const endHorizonDemand =
    demand * Math.pow(1 + inputs.monthlyGrowthRate, Math.max(0, inputs.simulationDurationMonths - 1));

  // 1. Production Capacity
  if (demand > inputs.dailyProductionCapacity) {
    const gap = demand - inputs.dailyProductionCapacity;
    const impact = gap * inputs.operatingDaysPerMonth * inputs.sellingPrice;
    const util =
      inputs.dailyProductionCapacity > 0
        ? (demand / inputs.dailyProductionCapacity) * 100
        : 999;
    bottlenecks.push({
      id: 'production-capacity',
      type: 'Production Capacity Constraint',
      severity: util >= 130 ? 'critical' : 'high',
      affectedCapacity: 'Daily Unit Output',
      currentLimit: inputs.dailyProductionCapacity,
      requiredCapacity: Number(demand.toFixed(1)),
      utilizationPct: Number(util.toFixed(1)),
      estimatedMonthlyFinancialImpact: Number(impact.toFixed(2)),
      description: `Expected daily demand (${demand} orders/day) exceeds daily production capacity (${inputs.dailyProductionCapacity} units/day), leaving ${gap.toFixed(1)} orders/day unfulfilled.`,
      correctiveActions: [
        `Expand daily production throughput by at least ${Math.ceil(gap)} units/day via equipment or shift extension.`,
        'Outsource peak-load sub-assembly or introduce batch pre-production.',
      ],
    });
  } else if (endHorizonDemand > inputs.dailyProductionCapacity && inputs.monthlyGrowthRate > 0) {
    bottlenecks.push({
      id: 'production-growth-ceiling',
      type: 'Upcoming Production Growth Ceiling',
      severity: 'moderate',
      affectedCapacity: 'Projected Horizon Output',
      currentLimit: inputs.dailyProductionCapacity,
      requiredCapacity: Number(endHorizonDemand.toFixed(1)),
      utilizationPct: Number(((endHorizonDemand / Math.max(1, inputs.dailyProductionCapacity)) * 100).toFixed(1)),
      estimatedMonthlyFinancialImpact: Number(
        (
          (endHorizonDemand - inputs.dailyProductionCapacity) *
          inputs.operatingDaysPerMonth *
          inputs.sellingPrice *
          0.5
        ).toFixed(2)
      ),
      description: `While Month 1 demand fits capacity, compounded growth pushes projected demand to ${endHorizonDemand.toFixed(1)} orders/day within ${inputs.simulationDurationMonths} months, surpassing the ${inputs.dailyProductionCapacity}/day limit.`,
      correctiveActions: [
        'Schedule phased capacity upgrades before demand crosses 85% utilization.',
      ],
    });
  }

  // 2. Delivery Capacity
  if (demand > inputs.maxDeliveryCapacity) {
    const gap = demand - inputs.maxDeliveryCapacity;
    const impact = gap * inputs.operatingDaysPerMonth * inputs.sellingPrice;
    const util =
      inputs.maxDeliveryCapacity > 0
        ? (demand / inputs.maxDeliveryCapacity) * 100
        : 999;
    bottlenecks.push({
      id: 'delivery-capacity',
      type: 'Delivery Fulfillment Bottleneck',
      severity: util >= 125 ? 'critical' : 'high',
      affectedCapacity: 'Daily Dispatch & Logistics',
      currentLimit: inputs.maxDeliveryCapacity,
      requiredCapacity: Number(demand.toFixed(1)),
      utilizationPct: Number(util.toFixed(1)),
      estimatedMonthlyFinancialImpact: Number(impact.toFixed(2)),
      description: `Expected daily orders (${demand}/day) exceed maximum daily delivery capacity (${inputs.maxDeliveryCapacity}/day), creating fulfillment backlogs.`,
      correctiveActions: [
        `Onboard secondary courier partners to lift dispatch capacity above ${Math.ceil(demand)}/day.`,
        'Consolidate delivery zones or introduce scheduled pickup windows.',
      ],
    });
  }

  // 3. Employee Throughput
  const employeeDailyCap = inputs.availableEmployees * inputs.ordersPerEmployeePerDay;
  if (demand > employeeDailyCap && inputs.availableEmployees >= 0) {
    const gap = demand - employeeDailyCap;
    const impact = gap * inputs.operatingDaysPerMonth * inputs.sellingPrice;
    const neededEmployees =
      inputs.ordersPerEmployeePerDay > 0
        ? Math.ceil(demand / inputs.ordersPerEmployeePerDay)
        : inputs.availableEmployees + 1;
    bottlenecks.push({
      id: 'employee-throughput',
      type: 'Staffing & Labor Capacity Deficit',
      severity: gap > demand * 0.25 ? 'critical' : 'high',
      affectedCapacity: 'Labor Throughput',
      currentLimit: employeeDailyCap,
      requiredCapacity: Number(demand.toFixed(1)),
      utilizationPct:
        employeeDailyCap > 0 ? Number(((demand / employeeDailyCap) * 100).toFixed(1)) : 999,
      estimatedMonthlyFinancialImpact: Number(impact.toFixed(2)),
      description: `${inputs.availableEmployees} staff handling ${inputs.ordersPerEmployeePerDay} orders/day each yields ${employeeDailyCap} orders/day, below expected demand (${demand}/day).`,
      correctiveActions: [
        `Hire ${Math.max(1, neededEmployees - inputs.availableEmployees)} additional operations staff or streamline fulfillment workflows.`,
        'Automate repetitive order packing and dispatch labeling.',
      ],
    });
  }

  // 4. Inventory vs. Demand & Supplier Lead Time
  if (demand > 0) {
    const inventoryDays = inputs.inventoryUnitsAvailable / demand;
    const requiredLeadBuffer = inputs.supplierLeadTimeDays * 1.25; // 25% safety stock margin
    if (inventoryDays < inputs.supplierLeadTimeDays) {
      const stockoutDaysPerCycle = Math.max(1, inputs.supplierLeadTimeDays - inventoryDays);
      const estimatedMonthlyHit =
        Math.min(inputs.operatingDaysPerMonth, stockoutDaysPerCycle * 1.5) *
        demand *
        inputs.sellingPrice;
      bottlenecks.push({
        id: 'inventory-lead-time',
        type: 'Inventory Stockout & Lead-Time Exposure',
        severity: inventoryDays < inputs.supplierLeadTimeDays * 0.5 ? 'critical' : 'high',
        affectedCapacity: 'Stock Buffer Coverage',
        currentLimit: Number(inventoryDays.toFixed(1)),
        requiredCapacity: Number(requiredLeadBuffer.toFixed(1)),
        utilizationPct: Number(
          Math.min(200, (inputs.supplierLeadTimeDays / Math.max(0.1, inventoryDays)) * 100).toFixed(1)
        ),
        estimatedMonthlyFinancialImpact: Number(estimatedMonthlyHit.toFixed(2)),
        description: `Current inventory (${inputs.inventoryUnitsAvailable} units) covers only ${inventoryDays.toFixed(1)} days of demand, which is shorter than your ${inputs.supplierLeadTimeDays}-day supplier lead time.`,
        correctiveActions: [
          `Increase safety stock to at least ${Math.ceil(demand * requiredLeadBuffer)} units to bridge the ${inputs.supplierLeadTimeDays}-day lead time.`,
          'Negotiate faster replenishment SLAs or establish a backup local supplier.',
        ],
      });
    }
  }

  // Sort by severity then financial impact
  const severityRank: Record<OperationalBottleneck['severity'], number> = {
    critical: 3,
    high: 2,
    moderate: 1,
  };
  bottlenecks.sort(
    (a, b) =>
      severityRank[b.severity] - severityRank[a.severity] ||
      b.estimatedMonthlyFinancialImpact - a.estimatedMonthlyFinancialImpact
  );

  return {
    mostRestrictiveBottleneck: bottlenecks.length > 0 ? bottlenecks[0] : null,
    bottlenecks,
    effectiveDailyCap: Number.isFinite(effectiveDailyCap) ? Number(effectiveDailyCap.toFixed(2)) : demand,
    unmetDailyOrders: Number(unmetDailyOrders.toFixed(2)),
    monthlyLostRevenue,
    capacityUtilizationPct,
  };
}
