import { jsPDF } from 'jspdf';
import type {
  AiStructuredAnalysis,
  BusinessProfile,
  FullSimulationBundle,
} from '../types';

export function formatCurrency(value: number | null | undefined, compact = false): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  if (compact) {
    const abs = Math.abs(value);
    const sign = value < 0 ? '-' : '';
    if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
    if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(1)}k`;
    return `${sign}$${Math.round(abs).toLocaleString()}`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: Math.abs(value) < 100 ? 2 : 0,
  }).format(value);
}

export function formatPct(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return `${value.toFixed(digits)}%`;
}

export function formatNumber(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: digits,
  }).format(value);
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function exportSimulationPdf(
  business: BusinessProfile,
  sim: FullSimulationBundle,
  aiAnalysis?: AiStructuredAnalysis | null
): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 48;

  const ensureSpace = (needed = 40) => {
    if (y + needed > 790) {
      doc.addPage();
      y = 48;
    }
  };

  const addHeading = (title: string) => {
    ensureSpace(36);
    y += 10;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(180, 140, 32);
    doc.text(title, margin, y);
    y += 6;
    doc.setDrawColor(210, 210, 210);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
  };

  const addLine = (text: string, bold = false, size = 9.5) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(30, 35, 42);
    const lines = doc.splitTextToSize(text, maxWidth) as string[];
    for (const line of lines) {
      ensureSpace(14);
      doc.text(line, margin, y);
      y += 13;
    }
  };

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(18, 20, 24);
  doc.text('VentureLens Validation Report', margin, y);
  y += 18;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(95, 102, 114);
  doc.text(
    `${business.name} · Generated ${formatDateTime(sim.createdAt)} · Seed #${sim.seed}`,
    margin,
    y
  );
  y += 18;

  // 1. Business Overview
  addHeading('1. Business Overview');
  addLine(`Business: ${business.name} (${business.category} · ${business.stage})`, true);
  addLine(`Model & Location: ${business.businessModel} · ${business.location}`);
  addLine(`Target Segment: ${business.targetSegment}`);
  addLine(`Description: ${business.description}`);

  // 2. Key Assumptions
  addHeading('2. Key Input Assumptions');
  addLine(
    `Initial Capital: ${formatCurrency(sim.inputs.initialCapital)} | Additional Funding: ${formatCurrency(sim.inputs.additionalFunding)} | Emergency Reserve: ${formatCurrency(sim.inputs.emergencyReserve)} | Loan: ${formatCurrency(sim.inputs.loanAmount)}`
  );
  addLine(
    `Selling Price: ${formatCurrency(sim.inputs.sellingPrice)} | Daily Demand: ${sim.inputs.expectedDailyOrders} orders/day | Growth: ${(sim.inputs.monthlyGrowthRate * 100).toFixed(1)}%/mo | Operating Days: ${sim.inputs.operatingDaysPerMonth}/mo`
  );
  addLine(
    `Variable Cost/Unit: ${formatCurrency(sim.financials.variableCostPerUnit)} | Monthly Fixed Expenses: ${formatCurrency(sim.financials.monthlyFixedExpenses)}`
  );
  addLine(
    `Capacity Limits: Production ${sim.inputs.dailyProductionCapacity}/day | Delivery ${sim.inputs.maxDeliveryCapacity}/day | Staff ${sim.inputs.availableEmployees} (${sim.inputs.ordersPerEmployeePerDay} orders/staff/day)`
  );

  // 3. Financial Summary
  addHeading('3. Deterministic Financial Summary (Month 1 Baseline)');
  addLine(`Monthly Revenue: ${formatCurrency(sim.financials.monthlyRevenue)}`);
  addLine(`Monthly Variable Cost: ${formatCurrency(sim.financials.monthlyVariableCost)}`);
  addLine(`Monthly Fixed Expenses: ${formatCurrency(sim.financials.monthlyFixedExpenses)}`);
  addLine(
    `Monthly Operating Profit: ${formatCurrency(sim.financials.monthlyOperatingProfit)} (${formatPct(sim.financials.profitMarginPct)} margin)`
  );
  addLine(
    `Contribution Margin: ${formatCurrency(sim.financials.contributionMarginPerUnit)}/unit (${formatPct(sim.financials.contributionMarginRatio * 100)})`
  );
  addLine(
    `Operating Break-Even: ${sim.financials.breakEvenDailyDemand !== null ? `${sim.financials.breakEvenDailyDemand} orders/day` : 'Not achievable at current unit economics'}`
  );
  addLine(
    `Cash Runway: ${sim.financials.isCashFlowPositive ? 'Cash-Flow Positive' : `${sim.financials.cashRunwayMonths} months (excluding emergency reserve)`}`
  );

  // 4. Monte Carlo & Survival Analysis
  addHeading(`4. Monte Carlo & Survival Analysis (${sim.iterations.toLocaleString()} Trials · ${sim.durationMonths}M)`);
  addLine(`Classification: ${sim.survival.classification}`, true);
  addLine(`Survival Probability (Cash > $0 across ${sim.durationMonths}M): ${formatPct(sim.monteCarlo.survivalProbability)}`);
  addLine(`Cash Depletion Probability: ${formatPct(sim.monteCarlo.probabilityOfCashDepletion)}`);
  addLine(`Monthly Operating Loss Probability: ${formatPct(sim.monteCarlo.probabilityOfNegativeMonthlyProfit)}`);
  addLine(
    `Ending Cash Distribution: P10 ${formatCurrency(sim.monteCarlo.p10EndingCash)} | Median ${formatCurrency(sim.monteCarlo.medianEndingCash)} | P90 ${formatCurrency(sim.monteCarlo.p90EndingCash)}`
  );
  addLine(sim.survival.explanation);

  // 5. Failure Points & Operational Risks
  addHeading('5. Failure Thresholds & Operational Bottlenecks');
  for (const stmt of sim.failurePoints.summaryStatements) {
    addLine(`• ${stmt}`);
  }
  addLine(
    `Minimum Initial Capital Required: ${formatCurrency(sim.failurePoints.minimumInitialCapitalRequired)} | Max Tolerable Fixed Expenses: ${formatCurrency(sim.failurePoints.maximumTolerableFixedExpenses)}`
  );
  if (sim.bottlenecks.bottlenecks.length === 0) {
    addLine('No active operational capacity bottlenecks detected under current demand.');
  } else {
    for (const b of sim.bottlenecks.bottlenecks) {
      addLine(
        `• [${b.severity.toUpperCase()}] ${b.type}: ${b.description} (Impact: ${formatCurrency(b.estimatedMonthlyFinancialImpact)}/mo)`
      );
    }
  }

  // 6. Scenario Comparison
  addHeading('6. Scenario Comparison');
  const sList = [sim.scenarios.optimistic, sim.scenarios.baseline, sim.scenarios.pessimistic];
  for (const sc of sList) {
    addLine(
      `${sc.label}: Revenue ${formatCurrency(sc.financials.monthlyRevenue)}/mo | Profit ${formatCurrency(sc.financials.monthlyOperatingProfit)}/mo | Survival ${formatPct(sc.monteCarlo.survivalProbability)} | Median End Cash ${formatCurrency(sc.monteCarlo.medianEndingCash)}`
    );
  }

  // 7. AI Recommendations (if available)
  if (aiAnalysis) {
    addHeading('7. AI Executive Recommendations');
    addLine(aiAnalysis.executiveAssessment);
    for (const item of aiAnalysis.prioritizedNextActions.slice(0, 5)) {
      addLine(`• ${item.recommendedAction} — ${item.expectedMeasurableImpact}`, true);
      addLine(`  Rationale: ${item.reason} (${item.confidenceOrLimitation})`);
    }
  }

  // 8. Limitations & Disclaimers
  addHeading('8. Limitations & Methodological Disclaimer');
  addLine(sim.survival.disclaimer);

  const safeName = business.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`venturelens-report-${safeName}.pdf`);
}
