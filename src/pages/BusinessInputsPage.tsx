import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Info, Play, Save } from 'lucide-react';
import EmptySimulationState from '../components/EmptySimulationState';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../lib/api';
import { formatCurrency } from '../lib/format';
import type { BusinessInputs, ConfidenceLevel, FieldConfidenceMap } from '../types';

interface FieldDef {
  key: keyof BusinessInputs;
  label: string;
  hint: string;
  unit: 'currency' | 'number' | 'percent' | 'days' | 'hours';
  step?: string;
  min?: number;
  max?: number;
}

const SECTIONS: Array<{ id: string; title: string; subtitle: string; fields: FieldDef[] }> = [
  {
    id: 'A',
    title: 'A. Initial Investment & Liquidity',
    subtitle: 'Capital available at launch and ring-fenced emergency reserves.',
    fields: [
      { key: 'initialCapital', label: 'Initial Capital ($)', hint: 'Founder equity committed at launch.', unit: 'currency', min: 0 },
      { key: 'additionalFunding', label: 'Additional Funding ($)', hint: 'Grants, angel tranches, or committed secondary capital.', unit: 'currency', min: 0 },
      { key: 'emergencyReserve', label: 'Emergency Reserve ($)', hint: 'Protected buffer excluded from operating burn runway.', unit: 'currency', min: 0 },
      { key: 'loanAmount', label: 'Loan Amount ($)', hint: 'Debt facility available in starting cash balance.', unit: 'currency', min: 0 },
    ],
  },
  {
    id: 'B',
    title: 'B. Revenue Assumptions',
    subtitle: 'Unit pricing, daily customer order volume, and monthly growth rate.',
    fields: [
      { key: 'sellingPrice', label: 'Selling Price per Unit ($)', hint: 'Average net revenue collected per unit sold.', unit: 'currency', step: '0.5', min: 0 },
      { key: 'expectedDailyOrders', label: 'Expected Daily Customers / Orders', hint: 'Baseline daily unit demand prior to capacity caps.', unit: 'number', step: '1', min: 0 },
      { key: 'monthlyGrowthRate', label: 'Expected Monthly Growth (%)', hint: 'Compounded monthly demand growth percentage.', unit: 'percent', step: '0.5', min: -50, max: 100 },
      { key: 'averageOrderValue', label: 'Average Order Value ($)', hint: 'Reference basket value per checkout.', unit: 'currency', step: '0.5', min: 0 },
      { key: 'operatingDaysPerMonth', label: 'Operating Days / Month', hint: 'Active revenue days per month (1–31).', unit: 'days', step: '1', min: 1, max: 31 },
    ],
  },
  {
    id: 'C',
    title: 'C. Variable Expenses (Per Unit)',
    subtitle: 'Direct costs incurred for each unit produced and delivered.',
    fields: [
      { key: 'rawMaterialCost', label: 'Raw Material Cost / Unit ($)', hint: 'Direct COGS or ingredients per unit.', unit: 'currency', step: '0.1', min: 0 },
      { key: 'packagingCost', label: 'Packaging Cost / Unit ($)', hint: 'Containers, boxes, and labeling per unit.', unit: 'currency', step: '0.1', min: 0 },
      { key: 'deliveryCost', label: 'Delivery Cost / Unit ($)', hint: 'Courier, shipping, or last-mile cost per unit.', unit: 'currency', step: '0.1', min: 0 },
      { key: 'paymentProcessingFee', label: 'Payment Processing Fee / Unit ($)', hint: 'Card/gateway transaction cost per unit.', unit: 'currency', step: '0.05', min: 0 },
      { key: 'otherVariableCost', label: 'Other Variable Expenses / Unit ($)', hint: 'Commissions or variable fulfillment consumables.', unit: 'currency', step: '0.1', min: 0 },
    ],
  },
  {
    id: 'D',
    title: 'D. Fixed Expenses (Monthly)',
    subtitle: 'Recurring overhead independent of daily order volume.',
    fields: [
      { key: 'monthlyRent', label: 'Monthly Rent ($)', hint: 'Facility, retail, or production lease.', unit: 'currency', min: 0 },
      { key: 'employeeSalaries', label: 'Employee Salaries ($)', hint: 'Monthly payroll and employer taxes.', unit: 'currency', min: 0 },
      { key: 'utilities', label: 'Utilities ($)', hint: 'Electricity, gas, water, and internet.', unit: 'currency', min: 0 },
      { key: 'marketingExpenses', label: 'Marketing Expenses ($)', hint: 'Monthly acquisition and promotional budget.', unit: 'currency', min: 0 },
      { key: 'softwareSubscriptions', label: 'Software Subscriptions ($)', hint: 'POS, accounting, cloud, and CRM tools.', unit: 'currency', min: 0 },
      { key: 'otherFixedExpenses', label: 'Other Monthly Fixed Expenses ($)', hint: 'Insurance, compliance, and miscellaneous overhead.', unit: 'currency', min: 0 },
    ],
  },
  {
    id: 'E',
    title: 'E. Operational Parameters',
    subtitle: 'Physical throughput ceilings, staffing capacity, and supplier lead times.',
    fields: [
      { key: 'dailyProductionCapacity', label: 'Daily Production Capacity (units)', hint: 'Maximum units producible per operating day.', unit: 'number', min: 0 },
      { key: 'maxDeliveryCapacity', label: 'Max Delivery Capacity (orders/day)', hint: 'Maximum orders dispatchable per day.', unit: 'number', min: 0 },
      { key: 'availableEmployees', label: 'Available Operational Staff', hint: 'Active staff fulfilling daily orders.', unit: 'number', min: 0 },
      { key: 'ordersPerEmployeePerDay', label: 'Orders per Employee / Day', hint: 'Operational throughput capacity per employee.', unit: 'number', min: 0 },
      { key: 'inventoryUnitsAvailable', label: 'Inventory Units Available', hint: 'On-hand stock buffer before replenishment.', unit: 'number', min: 0 },
      { key: 'supplierLeadTimeDays', label: 'Supplier Lead Time (days)', hint: 'Replenishment cycle time from suppliers.', unit: 'days', min: 0 },
      { key: 'operatingHoursPerDay', label: 'Operating Hours / Day', hint: 'Active shift hours per operating day.', unit: 'hours', min: 1, max: 24 },
    ],
  },
];

const CONFIDENCE_OPTIONS: Array<{ value: ConfidenceLevel; label: string }> = [
  { value: 'verified', label: 'Verified' },
  { value: 'estimated', label: 'User Estimated' },
  { value: 'assumed', label: 'System Assumed' },
];

export default function BusinessInputsPage() {
  const {
    selectedBusiness,
    assumptions,
    confidence,
    saveAssumptions,
    runSimulation,
    simulating,
  } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState<BusinessInputs | null>(assumptions);
  const [confMap, setConfMap] = useState<FieldConfidenceMap | null>(confidence);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setForm(assumptions);
    setConfMap(confidence);
  }, [assumptions, confidence, selectedBusiness?.id]);

  const confidenceStats = useMemo(() => {
    if (!confMap) return { verified: 0, estimated: 0, assumed: 0, total: 0 };
    const vals = Object.values(confMap);
    return {
      verified: vals.filter((v) => v === 'verified').length,
      estimated: vals.filter((v) => v === 'estimated').length,
      assumed: vals.filter((v) => v === 'assumed').length,
      total: vals.length,
    };
  }, [confMap]);

  const liveUnitSummary = useMemo(() => {
    if (!form) return null;
    const varCost =
      form.rawMaterialCost +
      form.packagingCost +
      form.deliveryCost +
      form.paymentProcessingFee +
      form.otherVariableCost;
    const cm = form.sellingPrice - varCost;
    const fixed =
      form.monthlyRent +
      form.employeeSalaries +
      form.utilities +
      form.marketingExpenses +
      form.softwareSubscriptions +
      form.otherFixedExpenses;
    const cap = Math.min(
      form.dailyProductionCapacity,
      form.maxDeliveryCapacity,
      form.availableEmployees > 0 && form.ordersPerEmployeePerDay > 0
        ? form.availableEmployees * form.ordersPerEmployeePerDay
        : Infinity
    );
    const effDemand = Math.min(form.expectedDailyOrders, cap);
    const monthlyRev = effDemand * form.operatingDaysPerMonth * form.sellingPrice;
    const monthlyProfit = effDemand * form.operatingDaysPerMonth * cm - fixed;
    const breakEven = cm > 0 && form.operatingDaysPerMonth > 0 ? fixed / (cm * form.operatingDaysPerMonth) : null;
    return { varCost, cm, fixed, effDemand, monthlyRev, monthlyProfit, breakEven };
  }, [form]);

  if (!selectedBusiness || !form || !confMap) {
    return <EmptySimulationState />;
  }

  const updateField = (field: FieldDef, rawVal: string) => {
    const parsed = Number(rawVal);
    if (!Number.isFinite(parsed)) return;
    const storedVal = field.unit === 'percent' ? parsed / 100 : parsed;
    setForm((prev) => (prev ? { ...prev, [field.key]: storedVal } : prev));
    setConfMap((prev) =>
      prev && prev[field.key] === 'assumed' ? { ...prev, [field.key]: 'estimated' } : prev
    );
  };

  const getDisplayValue = (field: FieldDef) => {
    const v = form[field.key];
    return field.unit === 'percent' ? Number((v * 100).toFixed(2)) : v;
  };

  const handleSaveOnly = async () => {
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      await saveAssumptions(form, confMap);
      setFeedback('Assumptions and confidence classifications saved.');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAndSimulate = async () => {
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      await saveAssumptions(form, confMap);
      await runSimulation({ inputsOverride: form, confidenceOverride: confMap });
      navigate('/app');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-white">
            Business Inputs & Assumption Confidence
          </h1>
          <p className="text-sm text-[#9CA3AF] mt-1">
            Configuring assumptions for <span className="text-white font-medium">{selectedBusiness.name}</span>. Classify each parameter as Verified, User Estimated, or System Assumed.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            disabled={saving || simulating}
            onClick={handleSaveOnly}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1A1F28] border border-white/[0.1] text-white text-sm font-medium hover:bg-[#232A36] transition-colors cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Draft'}</span>
          </button>
          <button
            type="button"
            disabled={saving || simulating}
            onClick={handleSaveAndSimulate}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#D4AF37] text-[#0B0D10] text-sm font-semibold hover:bg-[#E5C158] transition-colors cursor-pointer disabled:opacity-50"
          >
            <Play className="w-4 h-4" />
            <span>{simulating ? 'Simulating...' : 'Save & Run Simulation'}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="p-3 rounded-lg bg-[#10B981]/10 border border-[#10B981]/30 text-xs text-[#6EE7B7] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}
      {error && (
        <div className="p-3 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs text-[#FCA5A5]">
          {error}
        </div>
      )}

      {/* Assumption Confidence Tracker + Live Unit Economics Preview */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-semibold text-white">Assumption Confidence Tracker</h2>
            <span className="text-xs text-[#9CA3AF]">
              Data confidence measures input reliability, distinct from survival probability.
            </span>
          </div>
          <div className="grid grid-cols-3 gap-4 mb-3">
            <div className="p-3 rounded-lg bg-[#0B0D10] border border-white/[0.06]">
              <div className="text-xs text-[#10B981]">Verified</div>
              <div className="font-mono text-xl font-semibold text-white tabular-nums mt-0.5">
                {confidenceStats.verified}
                <span className="text-xs text-[#6B7280] font-normal">/{confidenceStats.total}</span>
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#0B0D10] border border-white/[0.06]">
              <div className="text-xs text-[#F59E0B]">User Estimated</div>
              <div className="font-mono text-xl font-semibold text-white tabular-nums mt-0.5">
                {confidenceStats.estimated}
                <span className="text-xs text-[#6B7280] font-normal">/{confidenceStats.total}</span>
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#0B0D10] border border-white/[0.06]">
              <div className="text-xs text-[#9CA3AF]">System Assumed</div>
              <div className="font-mono text-xl font-semibold text-white tabular-nums mt-0.5">
                {confidenceStats.assumed}
                <span className="text-xs text-[#6B7280] font-normal">/{confidenceStats.total}</span>
              </div>
            </div>
          </div>
          <p className="text-xs text-[#9CA3AF]">
            Highest-impact uncertain inputs to verify with pilot data:{' '}
            <span className="text-white">Expected Daily Orders</span>,{' '}
            <span className="text-white">Selling Price</span>, and{' '}
            <span className="text-white">Raw Material Cost</span>.
          </p>
        </div>

        {liveUnitSummary && (
          <div className="lg:col-span-5 bg-[#12151B] border border-white/[0.08] rounded-xl p-5 grid grid-cols-2 gap-4 content-center">
            <div>
              <div className="text-xs text-[#9CA3AF]">Variable Cost / Unit</div>
              <div className="font-mono text-lg font-semibold text-white tabular-nums">
                {formatCurrency(liveUnitSummary.varCost)}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#9CA3AF]">Contribution Margin</div>
              <div
                className={`font-mono text-lg font-semibold tabular-nums ${
                  liveUnitSummary.cm > 0 ? 'text-[#10B981]' : 'text-[#EF4444]'
                }`}
              >
                {formatCurrency(liveUnitSummary.cm)}/unit
              </div>
            </div>
            <div>
              <div className="text-xs text-[#9CA3AF]">Monthly Fixed Overhead</div>
              <div className="font-mono text-lg font-semibold text-white tabular-nums">
                {formatCurrency(liveUnitSummary.fixed)}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#9CA3AF]">Est. Month-1 Profit</div>
              <div
                className={`font-mono text-lg font-semibold tabular-nums ${
                  liveUnitSummary.monthlyProfit >= 0 ? 'text-[#10B981]' : 'text-[#EF4444]'
                }`}
              >
                {formatCurrency(liveUnitSummary.monthlyProfit)}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Sections A - E */}
      <div className="space-y-6">
        {SECTIONS.map((sec) => (
          <section
            key={sec.id}
            className="bg-[#12151B] border border-white/[0.08] rounded-xl p-6"
          >
            <div className="mb-5 pb-3 border-b border-white/[0.06]">
              <h2 className="font-display text-lg font-semibold text-white">{sec.title}</h2>
              <p className="text-xs text-[#9CA3AF] mt-0.5">{sec.subtitle}</p>
            </div>

            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
              {sec.fields.map((field) => {
                const conf = confMap[field.key];
                return (
                  <div
                    key={field.key}
                    className="p-4 rounded-lg bg-[#0E1116] border border-white/[0.06] space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <label className="text-xs font-medium text-white leading-snug">
                        {field.label}
                      </label>
                      <select
                        aria-label={`${field.label} confidence`}
                        value={conf}
                        onChange={(e) =>
                          setConfMap((prev) =>
                            prev ? { ...prev, [field.key]: e.target.value as ConfidenceLevel } : prev
                          )
                        }
                        className={`text-[11px] bg-[#141820] border rounded px-2 py-0.5 focus:outline-none cursor-pointer ${
                          conf === 'verified'
                            ? 'border-[#10B981]/40 text-[#10B981]'
                            : conf === 'estimated'
                            ? 'border-[#F59E0B]/40 text-[#F59E0B]'
                            : 'border-white/[0.15] text-[#9CA3AF]'
                        }`}
                      >
                        {CONFIDENCE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <input
                      type="number"
                      step={field.step ?? '1'}
                      min={field.min}
                      max={field.max}
                      value={getDisplayValue(field)}
                      onChange={(e) => updateField(field, e.target.value)}
                      className="w-full bg-[#0B0D10] border border-white/[0.12] rounded-lg px-3 py-2 font-mono text-sm text-white tabular-nums focus:outline-none focus:border-[#D4AF37]"
                    />

                    <p className="text-[11px] text-[#6B7280] flex items-start gap-1.5 leading-relaxed">
                      <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#9CA3AF]" />
                      <span>{field.hint}</span>
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
