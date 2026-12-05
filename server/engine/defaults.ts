import type { BusinessInputs, FieldConfidenceMap } from './types.ts';

export const DEFAULT_BUSINESS_INPUTS: BusinessInputs = {
  // A. Initial Investment
  initialCapital: 65000,
  additionalFunding: 15000,
  emergencyReserve: 10000,
  loanAmount: 0,

  // B. Revenue Assumptions
  sellingPrice: 38,
  expectedDailyOrders: 36,
  monthlyGrowthRate: 0.035,
  averageOrderValue: 38,
  operatingDaysPerMonth: 26,

  // C. Variable Expenses
  rawMaterialCost: 11.5,
  packagingCost: 2.2,
  deliveryCost: 3.5,
  paymentProcessingFee: 1.2,
  otherVariableCost: 0.6,

  // D. Fixed Expenses
  monthlyRent: 3400,
  employeeSalaries: 7200,
  utilities: 650,
  marketingExpenses: 2100,
  softwareSubscriptions: 480,
  otherFixedExpenses: 670,

  // E. Operational Parameters
  dailyProductionCapacity: 50,
  availableEmployees: 3,
  ordersPerEmployeePerDay: 18,
  inventoryUnitsAvailable: 420,
  supplierLeadTimeDays: 6,
  maxDeliveryCapacity: 45,
  operatingHoursPerDay: 10,

  // F. Simulation Settings
  simulationDurationMonths: 12,
  iterations: 5000,
  demandVolatility: 0.22,
  costVolatility: 0.1,
  priceVolatility: 0.04,
  growthVolatility: 0.02,
  randomSeed: 42026,
};

export const DEFAULT_FIELD_CONFIDENCE: FieldConfidenceMap = {
  initialCapital: 'verified',
  additionalFunding: 'estimated',
  emergencyReserve: 'verified',
  loanAmount: 'verified',

  sellingPrice: 'verified',
  expectedDailyOrders: 'estimated',
  monthlyGrowthRate: 'assumed',
  averageOrderValue: 'estimated',
  operatingDaysPerMonth: 'verified',

  rawMaterialCost: 'verified',
  packagingCost: 'verified',
  deliveryCost: 'estimated',
  paymentProcessingFee: 'verified',
  otherVariableCost: 'assumed',

  monthlyRent: 'verified',
  employeeSalaries: 'verified',
  utilities: 'estimated',
  marketingExpenses: 'estimated',
  softwareSubscriptions: 'verified',
  otherFixedExpenses: 'assumed',

  dailyProductionCapacity: 'verified',
  availableEmployees: 'verified',
  ordersPerEmployeePerDay: 'estimated',
  inventoryUnitsAvailable: 'verified',
  supplierLeadTimeDays: 'estimated',
  maxDeliveryCapacity: 'estimated',
  operatingHoursPerDay: 'verified',

  simulationDurationMonths: 'assumed',
  iterations: 'assumed',
  demandVolatility: 'assumed',
  costVolatility: 'assumed',
  priceVolatility: 'assumed',
  growthVolatility: 'assumed',
  randomSeed: 'assumed',
};

export const INPUT_FIELD_METADATA: Record<
  keyof BusinessInputs,
  { label: string; unit: 'currency' | 'number' | 'percent' | 'days' | 'hours'; help: string; section: string }
> = {
  initialCapital: {
    label: 'Initial Capital',
    unit: 'currency',
    help: 'Cash equity committed by founders at launch.',
    section: 'Initial Investment',
  },
  additionalFunding: {
    label: 'Additional Funding Available',
    unit: 'currency',
    help: 'Committed grants, angel tranches, or secondary cash available at start.',
    section: 'Initial Investment',
  },
  emergencyReserve: {
    label: 'Emergency Reserve',
    unit: 'currency',
    help: 'Ring-fenced safety buffer excluded from operational burn runway.',
    section: 'Initial Investment',
  },
  loanAmount: {
    label: 'Loan Amount',
    unit: 'currency',
    help: 'Debt financing available as starting liquidity.',
    section: 'Initial Investment',
  },
  sellingPrice: {
    label: 'Selling Price per Unit',
    unit: 'currency',
    help: 'Net revenue collected per unit sold.',
    section: 'Revenue Assumptions',
  },
  expectedDailyOrders: {
    label: 'Expected Daily Orders',
    unit: 'number',
    help: 'Baseline customer demand in units/orders per operating day.',
    section: 'Revenue Assumptions',
  },
  monthlyGrowthRate: {
    label: 'Expected Monthly Growth Rate',
    unit: 'percent',
    help: 'Compounded monthly customer demand growth rate.',
    section: 'Revenue Assumptions',
  },
  averageOrderValue: {
    label: 'Average Order Value',
    unit: 'currency',
    help: 'Reference ticket value per checkout.',
    section: 'Revenue Assumptions',
  },
  operatingDaysPerMonth: {
    label: 'Operating Days / Month',
    unit: 'days',
    help: 'Active revenue-generating days each month (1 to 31).',
    section: 'Revenue Assumptions',
  },
  rawMaterialCost: {
    label: 'Raw Material Cost / Unit',
    unit: 'currency',
    help: 'Direct cost of goods or ingredients per unit.',
    section: 'Variable Expenses',
  },
  packagingCost: {
    label: 'Packaging Cost / Unit',
    unit: 'currency',
    help: 'Boxes, labels, and fulfillment packaging per unit.',
    section: 'Variable Expenses',
  },
  deliveryCost: {
    label: 'Delivery Cost / Unit',
    unit: 'currency',
    help: 'Shipping or last-mile courier expense per unit.',
    section: 'Variable Expenses',
  },
  paymentProcessingFee: {
    label: 'Payment Processing Fee / Unit',
    unit: 'currency',
    help: 'Card/gateway transaction fee per unit sold.',
    section: 'Variable Expenses',
  },
  otherVariableCost: {
    label: 'Other Variable Cost / Unit',
    unit: 'currency',
    help: 'Commissions, returns allowance, or variable consumables.',
    section: 'Variable Expenses',
  },
  monthlyRent: {
    label: 'Monthly Rent',
    unit: 'currency',
    help: 'Facility, retail, or workspace lease expense.',
    section: 'Fixed Expenses',
  },
  employeeSalaries: {
    label: 'Employee Salaries',
    unit: 'currency',
    help: 'Total monthly payroll including benefits.',
    section: 'Fixed Expenses',
  },
  utilities: {
    label: 'Utilities',
    unit: 'currency',
    help: 'Power, water, internet, and facility services.',
    section: 'Fixed Expenses',
  },
  marketingExpenses: {
    label: 'Marketing Expenses',
    unit: 'currency',
    help: 'Monthly customer acquisition and promotional spend.',
    section: 'Fixed Expenses',
  },
  softwareSubscriptions: {
    label: 'Software Subscriptions',
    unit: 'currency',
    help: 'POS, accounting, cloud, and SaaS tools.',
    section: 'Fixed Expenses',
  },
  otherFixedExpenses: {
    label: 'Other Monthly Fixed Expenses',
    unit: 'currency',
    help: 'Insurance, legal, accounting, and miscellaneous overhead.',
    section: 'Fixed Expenses',
  },
  dailyProductionCapacity: {
    label: 'Daily Production Capacity',
    unit: 'number',
    help: 'Maximum units your operations can produce per day.',
    section: 'Operational Parameters',
  },
  availableEmployees: {
    label: 'Available Employees',
    unit: 'number',
    help: 'Active operational staff handling fulfillment.',
    section: 'Operational Parameters',
  },
  ordersPerEmployeePerDay: {
    label: 'Orders / Employee / Day',
    unit: 'number',
    help: 'Average fulfillment throughput per staff member.',
    section: 'Operational Parameters',
  },
  inventoryUnitsAvailable: {
    label: 'Inventory Units Available',
    unit: 'number',
    help: 'Current stock buffer on hand in units.',
    section: 'Operational Parameters',
  },
  supplierLeadTimeDays: {
    label: 'Supplier Lead Time',
    unit: 'days',
    help: 'Days required to replenish stock after ordering.',
    section: 'Operational Parameters',
  },
  maxDeliveryCapacity: {
    label: 'Max Delivery Capacity / Day',
    unit: 'number',
    help: 'Maximum orders dispatchable per day.',
    section: 'Operational Parameters',
  },
  operatingHoursPerDay: {
    label: 'Operating Hours / Day',
    unit: 'hours',
    help: 'Daily active operating shift hours.',
    section: 'Operational Parameters',
  },
  simulationDurationMonths: {
    label: 'Simulation Duration (Months)',
    unit: 'number',
    help: 'Forecast horizon for cash flow and survival testing (6-36 months).',
    section: 'Simulation Settings',
  },
  iterations: {
    label: 'Monte Carlo Iterations',
    unit: 'number',
    help: 'Number of stochastic trials (1,000 to 20,000).',
    section: 'Simulation Settings',
  },
  demandVolatility: {
    label: 'Demand Volatility',
    unit: 'percent',
    help: 'Monthly demand standard deviation around expected orders.',
    section: 'Simulation Settings',
  },
  costVolatility: {
    label: 'Cost Volatility',
    unit: 'percent',
    help: 'Monthly unit cost fluctuation due to supplier/input shifts.',
    section: 'Simulation Settings',
  },
  priceVolatility: {
    label: 'Price Volatility',
    unit: 'percent',
    help: 'Effective selling price variance from discounting or mix shifts.',
    section: 'Simulation Settings',
  },
  growthVolatility: {
    label: 'Growth Volatility',
    unit: 'percent',
    help: 'Uncertainty around monthly compounded demand growth.',
    section: 'Simulation Settings',
  },
  randomSeed: {
    label: 'Random Seed',
    unit: 'number',
    help: 'Seed for reproducible Monte Carlo simulations.',
    section: 'Simulation Settings',
  },
};
