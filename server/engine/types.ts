export type ConfidenceLevel = 'verified' | 'estimated' | 'assumed';

export interface BusinessProfile {
  id: string;
  userId: string;
  name: string;
  category: string;
  description: string;
  location: string;
  businessModel: string;
  stage: string;
  targetSegment: string;
  createdAt: string;
  updatedAt: string;
}

export interface BusinessInputs {
  // A. Initial Investment
  initialCapital: number;
  additionalFunding: number;
  emergencyReserve: number;
  loanAmount: number;

  // B. Revenue Assumptions
  sellingPrice: number;
  expectedDailyOrders: number;
  monthlyGrowthRate: number; // decimal e.g. 0.04 for 4%
  averageOrderValue: number; // informational or multi-unit basket reference
  operatingDaysPerMonth: number;

  // C. Variable Expenses (per unit)
  rawMaterialCost: number;
  packagingCost: number;
  deliveryCost: number;
  paymentProcessingFee: number;
  otherVariableCost: number;

  // D. Fixed Expenses (per month)
  monthlyRent: number;
  employeeSalaries: number;
  utilities: number;
  marketingExpenses: number;
  softwareSubscriptions: number;
  otherFixedExpenses: number;

  // E. Operational Parameters
  dailyProductionCapacity: number;
  availableEmployees: number;
  ordersPerEmployeePerDay: number;
  inventoryUnitsAvailable: number;
  supplierLeadTimeDays: number;
  maxDeliveryCapacity: number;
  operatingHoursPerDay: number;

  // F. Simulation Settings
  simulationDurationMonths: number;
  iterations: number;
  demandVolatility: number; // std dev fraction e.g. 0.20
  costVolatility: number; // std dev fraction e.g. 0.10
  priceVolatility: number; // std dev fraction e.g. 0.05
  growthVolatility: number; // std dev absolute e.g. 0.02
  randomSeed: number;
}

export type FieldConfidenceMap = Record<keyof BusinessInputs, ConfidenceLevel>;

export interface MonthlyFinancialPoint {
  month: number;
  unconstrainedDailyDemand: number;
  effectiveDailyDemand: number;
  monthlyUnitsSold: number;
  monthlyRevenue: number;
  monthlyVariableCost: number;
  monthlyFixedExpenses: number;
  monthlyOperatingProfit: number;
  cumulativeProfit: number;
  cashBalance: number;
  initialCapitalRecovered: boolean;
}

export interface FinancialMetrics {
  totalStartingCash: number;
  usableStartingCash: number;
  emergencyReserve: number;
  unconstrainedDailyDemand: number;
  effectiveDailyDemand: number;
  capacityLossOrdersPerDay: number;
  monthlyRevenue: number;
  variableCostPerUnit: number;
  monthlyVariableCost: number;
  monthlyFixedExpenses: number;
  monthlyTotalExpenses: number;
  monthlyOperatingProfit: number;
  profitMarginPct: number;
  contributionMarginPerUnit: number;
  contributionMarginRatio: number;
  isUnitEconomicsViable: boolean;
  breakEvenMonthlyUnits: number | null;
  breakEvenDailyDemand: number | null;
  initialInvestmentRecoveryMonths: number | null;
  isCashFlowPositive: boolean;
  cashRunwayMonths: number | null;
  endingCashBalance: number;
  monthlyProjections: MonthlyFinancialPoint[];
}

export interface DistributionBin {
  label: string;
  min: number;
  max: number;
  count: number;
  pct: number;
}

export interface FanChartPoint {
  month: number;
  p10: number;
  p25: number;
  p50: number;
  p75: number;
  p90: number;
  survivalPct: number;
}

export interface MonteCarloResult {
  iterations: number;
  durationMonths: number;
  seed: number;
  distributionNotes: string[];
  averageMonthlyRevenue: number;
  medianMonthlyRevenue: number;
  averageMonthlyProfit: number;
  medianMonthlyProfit: number;
  probabilityOfNegativeMonthlyProfit: number; // % of all simulated months with operating profit < 0
  probabilityOfOverallLoss: number; // % of iterations with cumulative operating profit < 0
  probabilityOfCashDepletion: number; // % of iterations where cash hits <= 0 during horizon
  survivalProbability: number; // 100 - probabilityOfCashDepletion
  averageEndingCash: number;
  medianEndingCash: number;
  p10EndingCash: number;
  p90EndingCash: number;
  expectedRunwayMonths: number;
  medianRunwayMonths: number;
  investmentRecoveryProbability: number;
  medianRecoveryMonth: number | null;
  revenueDistribution: DistributionBin[];
  profitDistribution: DistributionBin[];
  endingCashDistribution: DistributionBin[];
  runwayDistribution: { bucket: string; count: number; pct: number }[];
  monthlyCashFanChart: FanChartPoint[];
}

export type SurvivalClassification =
  | 'Strong Survival Outlook'
  | 'Moderate Risk'
  | 'High Risk'
  | 'Critical Survival Risk';

export interface SurvivalRiskFactor {
  factor: string;
  severity: 'critical' | 'high' | 'moderate';
  detail: string;
}

export interface SurvivalAssessment {
  classification: SurvivalClassification;
  survivalProbability: number;
  cashDepletionProbability: number;
  expectedRunwayMonths: number | null;
  isCashFlowPositive: boolean;
  averageEndingCash: number;
  capitalAdequacyRatio: number;
  monthlyOperatingProfit: number;
  breakEvenDailyDemand: number | null;
  triggeredRules: string[];
  explanation: string;
  mainRiskFactors: SurvivalRiskFactor[];
  disclaimer: string;
}

export interface FailurePoints {
  breakEvenDailyDemand: number | null;
  cashSurvivalDailyDemand: number | null;
  investmentRecoveryDailyDemand: number | null;
  minimumViableSellingPrice: number | null;
  cashSurvivalSellingPrice: number | null;
  maximumAffordableVariableCost: number | null;
  maximumTolerableFixedExpenses: number | null;
  minimumInitialCapitalRequired: number;
  demandDropToUnprofitablePct: number | null;
  demandDropToCashDepletionPct: number | null;
  costIncreaseToUnprofitablePct: number | null;
  summaryStatements: string[];
}

export interface OperationalBottleneck {
  id: string;
  type: string;
  severity: 'critical' | 'high' | 'moderate';
  affectedCapacity: string;
  currentLimit: number;
  requiredCapacity: number;
  utilizationPct: number;
  estimatedMonthlyFinancialImpact: number;
  description: string;
  correctiveActions: string[];
}

export interface BottleneckReport {
  mostRestrictiveBottleneck: OperationalBottleneck | null;
  bottlenecks: OperationalBottleneck[];
  effectiveDailyCap: number;
  unmetDailyOrders: number;
  monthlyLostRevenue: number;
  capacityUtilizationPct: number;
}

export interface ScenarioOutcome {
  id: string;
  name: string;
  label: string;
  description: string;
  adjustmentsSummary: string[];
  inputs: BusinessInputs;
  financials: FinancialMetrics;
  monteCarlo: MonteCarloResult;
  survival: SurvivalAssessment;
}

export interface ScenarioComparisonResult {
  optimistic: ScenarioOutcome;
  baseline: ScenarioOutcome;
  pessimistic: ScenarioOutcome;
  custom?: ScenarioOutcome[];
}

export interface DecisionOptionInput {
  id: string;
  label: string;
  category: 'Pricing' | 'Cost Reduction' | 'Demand Growth' | 'Capital' | 'Operations' | 'Custom';
  changesSummary: string;
  apply: (inputs: BusinessInputs) => BusinessInputs;
}

export interface DecisionOptionResult {
  id: string;
  label: string;
  category: string;
  changesSummary: string;
  baselineSurvival: number;
  newSurvival: number;
  survivalDelta: number;
  baselineProfit: number;
  newProfit: number;
  profitDelta: number;
  baselineRunway: number;
  newRunway: number;
  runwayDelta: number;
  baselineLossProb: number;
  newLossProb: number;
  lossProbDelta: number;
  baselineEndingCash: number;
  newEndingCash: number;
  endingCashDelta: number;
}

export interface FullSimulationBundle {
  id: string;
  businessId: string;
  userId: string;
  name: string;
  seed: number;
  iterations: number;
  durationMonths: number;
  inputs: BusinessInputs;
  confidence: FieldConfidenceMap;
  financials: FinancialMetrics;
  monteCarlo: MonteCarloResult;
  survival: SurvivalAssessment;
  failurePoints: FailurePoints;
  bottlenecks: BottleneckReport;
  scenarios: ScenarioComparisonResult;
  createdAt: string;
}

export interface AiRecommendationItem {
  problemIdentified: string;
  recommendedAction: string;
  reason: string;
  expectedMeasurableImpact: string;
  confidenceOrLimitation: string;
}

export interface AiStructuredAnalysis {
  executiveAssessment: string;
  mainFinancialRisks: string[];
  reasonsBusinessMayFail: string[];
  assumptionsRequiringVerification: string[];
  costReductionRecommendations: AiRecommendationItem[];
  pricingRecommendations: AiRecommendationItem[];
  demandImprovementStrategies: AiRecommendationItem[];
  capitalManagementRecommendations: AiRecommendationItem[];
  operationalImprovementStrategies: AiRecommendationItem[];
  prioritizedNextActions: AiRecommendationItem[];
  generatedAt: string;
  modelUsed: string;
}
