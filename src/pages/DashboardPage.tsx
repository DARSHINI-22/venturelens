import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Play, ShieldAlert } from 'lucide-react';
import EmptySimulationState from '../components/EmptySimulationState';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDateTime, formatPct } from '../lib/format';

export default function DashboardPage() {
  const { selectedBusiness, latestSimulation, runSimulation, simulating } = useAuth();

  if (!selectedBusiness || !latestSimulation) {
    return <EmptySimulationState />;
  }

  const { financials, monteCarlo, survival, scenarios, bottlenecks } = latestSimulation;

  const revenueExpenseData = financials.monthlyProjections.map((p) => ({
    month: `M${p.month}`,
    Revenue: p.monthlyRevenue,
    Expenses: Number((p.monthlyVariableCost + p.monthlyFixedExpenses).toFixed(2)),
  }));

  const scenarioCompareData = [
    {
      name: 'Optimistic',
      Profit: scenarios.optimistic.financials.monthlyOperatingProfit,
      Survival: scenarios.optimistic.monteCarlo.survivalProbability,
    },
    {
      name: 'Baseline',
      Profit: scenarios.baseline.financials.monthlyOperatingProfit,
      Survival: scenarios.baseline.monteCarlo.survivalProbability,
    },
    {
      name: 'Pessimistic',
      Profit: scenarios.pessimistic.financials.monthlyOperatingProfit,
      Survival: scenarios.pessimistic.monteCarlo.survivalProbability,
    },
  ];

  const survivalColor =
    survival.classification === 'Strong Survival Outlook'
      ? 'text-[#10B981]'
      : survival.classification === 'Moderate Risk'
      ? 'text-[#F59E0B]'
      : 'text-[#EF4444]';

  const majorRiskText =
    bottlenecks.mostRestrictiveBottleneck?.type ??
    survival.mainRiskFactors[0]?.factor ??
    'No Critical Risk Detected';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-white">
            {selectedBusiness.name} · Decision Overview
          </h1>
          <p className="text-xs text-[#9CA3AF] mt-1">
            Latest simulation: {formatDateTime(latestSimulation.createdAt)} ·{' '}
            {latestSimulation.iterations.toLocaleString()} iterations ·{' '}
            {latestSimulation.durationMonths}-month horizon · Seed #{latestSimulation.seed}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            to="/app/inputs"
            className="px-4 py-2 rounded-lg bg-[#141820] border border-white/[0.1] text-xs font-medium text-white hover:bg-[#1D222D] transition-colors"
          >
            Edit Assumptions
          </Link>
          <button
            disabled={simulating}
            onClick={() => runSimulation()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#D4AF37] text-[#0B0D10] text-xs font-semibold hover:bg-[#E5C158] transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{simulating ? 'Simulating...' : 'Rerun Simulation'}</span>
          </button>
        </div>
      </div>

      {/* 8 Core KPI Widgets */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="text-xs text-[#9CA3AF]">Total Initial Capital</div>
          <div className="font-mono text-2xl font-semibold text-white tabular-nums mt-1.5">
            {formatCurrency(financials.totalStartingCash)}
          </div>
          <div className="text-xs text-[#6B7280] mt-1">
            Usable: {formatCurrency(financials.usableStartingCash)}
          </div>
        </div>

        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="text-xs text-[#9CA3AF]">Estimated Monthly Revenue</div>
          <div className="font-mono text-2xl font-semibold text-white tabular-nums mt-1.5">
            {formatCurrency(financials.monthlyRevenue)}
          </div>
          <div className="text-xs text-[#6B7280] mt-1">
            {financials.effectiveDailyDemand} orders/day fulfilled
          </div>
        </div>

        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="text-xs text-[#9CA3AF]">Monthly Operating Profit</div>
          <div
            className={`font-mono text-2xl font-semibold tabular-nums mt-1.5 ${
              financials.monthlyOperatingProfit >= 0 ? 'text-[#10B981]' : 'text-[#EF4444]'
            }`}
          >
            {formatCurrency(financials.monthlyOperatingProfit)}
          </div>
          <div className="text-xs text-[#6B7280] mt-1">
            MC Mean: {formatCurrency(monteCarlo.averageMonthlyProfit)}
          </div>
        </div>

        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="text-xs text-[#9CA3AF]">Profit Margin</div>
          <div
            className={`font-mono text-2xl font-semibold tabular-nums mt-1.5 ${
              financials.profitMarginPct >= 0 ? 'text-[#10B981]' : 'text-[#EF4444]'
            }`}
          >
            {formatPct(financials.profitMarginPct)}
          </div>
          <div className="text-xs text-[#6B7280] mt-1">
            Contribution: {formatPct(financials.contributionMarginRatio * 100)}
          </div>
        </div>

        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="text-xs text-[#9CA3AF]">Break-Even Daily Demand</div>
          <div className="font-mono text-2xl font-semibold text-[#D4AF37] tabular-nums mt-1.5">
            {financials.breakEvenDailyDemand !== null
              ? `${financials.breakEvenDailyDemand} / day`
              : 'Unviable'}
          </div>
          <div className="text-xs text-[#6B7280] mt-1">
            Expected: {financials.unconstrainedDailyDemand}/day
          </div>
        </div>

        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="text-xs text-[#9CA3AF]">Survival Probability</div>
          <div className={`font-mono text-2xl font-semibold tabular-nums mt-1.5 ${survivalColor}`}>
            {formatPct(monteCarlo.survivalProbability)}
          </div>
          <div className="text-xs text-[#6B7280] mt-1">
            Cash depletion risk: {formatPct(monteCarlo.probabilityOfCashDepletion)}
          </div>
        </div>

        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="text-xs text-[#9CA3AF]">Cash Runway</div>
          <div
            className={`font-mono text-2xl font-semibold tabular-nums mt-1.5 ${
              financials.isCashFlowPositive
                ? 'text-[#10B981]'
                : (financials.cashRunwayMonths ?? 0) < 6
                ? 'text-[#EF4444]'
                : 'text-[#F59E0B]'
            }`}
          >
            {financials.isCashFlowPositive
              ? 'Cash-Flow +'
              : `${financials.cashRunwayMonths} mo`}
          </div>
          <div className="text-xs text-[#6B7280] mt-1">
            MC Avg Horizon: {monteCarlo.expectedRunwayMonths} mo
          </div>
        </div>

        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="text-xs text-[#9CA3AF]">Major Risk Indicator</div>
          <div className={`text-base font-semibold mt-1.5 ${survivalColor}`}>
            {survival.classification}
          </div>
          <div className="text-xs text-[#9CA3AF] mt-1 truncate" title={majorRiskText}>
            {majorRiskText}
          </div>
        </div>
      </div>

      {/* Primary Charts Row */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-white">Cash Balance Projection (P10 / Median / P90)</h2>
              <p className="text-xs text-[#9CA3AF]">Stochastic cash trajectory across {latestSimulation.durationMonths} months</p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monteCarlo.monthlyCashFanChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F2430" />
                <XAxis dataKey="month" stroke="#6B7280" tick={{ fontSize: 11 }} tickFormatter={(v) => `M${v}`} />
                <YAxis stroke="#6B7280" tick={{ fontSize: 11 }} tickFormatter={(v) => formatCurrency(v, true)} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#141820', borderColor: '#2A303E', fontSize: 12 }}
                  formatter={(v) => formatCurrency(Number(v ?? 0))}
                />
                <Area type="monotone" dataKey="p90" name="P90 Upside" stroke="#10B981" fill="#10B981" fillOpacity={0.1} />
                <Area type="monotone" dataKey="p50" name="Median Cash" stroke="#D4AF37" fill="#D4AF37" fillOpacity={0.18} strokeWidth={2} />
                <Area type="monotone" dataKey="p10" name="P10 Downside" stroke="#EF4444" fill="#EF4444" fillOpacity={0.1} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-white">Monthly Revenue vs. Total Expenses</h2>
              <p className="text-xs text-[#9CA3AF]">Deterministic baseline operating trajectory</p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueExpenseData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F2430" />
                <XAxis dataKey="month" stroke="#6B7280" tick={{ fontSize: 11 }} />
                <YAxis stroke="#6B7280" tick={{ fontSize: 11 }} tickFormatter={(v) => formatCurrency(v, true)} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#141820', borderColor: '#2A303E', fontSize: 12 }}
                  formatter={(v) => formatCurrency(Number(v ?? 0))}
                />
                <Bar dataKey="Revenue" fill="#D4AF37" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Expenses" fill="#4B5563" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Secondary Charts Row */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <h2 className="text-sm font-semibold text-white mb-1">Scenario Survival Comparison</h2>
          <p className="text-xs text-[#9CA3AF] mb-4">Survival probability across market cases</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={scenarioCompareData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F2430" />
                <XAxis dataKey="name" stroke="#6B7280" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} stroke="#6B7280" tick={{ fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#141820', borderColor: '#2A303E', fontSize: 12 }}
                  formatter={(v) => `${Number(v ?? 0)}%`}
                />
                <Bar dataKey="Survival" name="Survival %" fill="#10B981" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <h2 className="text-sm font-semibold text-white mb-1">Monthly Profit Distribution</h2>
          <p className="text-xs text-[#9CA3AF] mb-4">Histogram of average monthly profit outcomes</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monteCarlo.profitDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F2430" />
                <XAxis dataKey="label" stroke="#6B7280" tick={{ fontSize: 10 }} />
                <YAxis stroke="#6B7280" tick={{ fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#141820', borderColor: '#2A303E', fontSize: 12 }}
                  formatter={(v) => `${Number(v ?? 0)}% of trials`}
                />
                <Bar dataKey="pct" name="Share" fill="#D4AF37" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <h2 className="text-sm font-semibold text-white mb-1">Cumulative Survival Curve</h2>
          <p className="text-xs text-[#9CA3AF] mb-4">% of trials solvent at each month</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monteCarlo.monthlyCashFanChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F2430" />
                <XAxis dataKey="month" stroke="#6B7280" tick={{ fontSize: 11 }} tickFormatter={(v) => `M${v}`} />
                <YAxis domain={[0, 100]} stroke="#6B7280" tick={{ fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#141820', borderColor: '#2A303E', fontSize: 12 }}
                  formatter={(v) => `${Number(v ?? 0)}% solvent`}
                />
                <Line type="monotone" dataKey="survivalPct" name="Survival %" stroke="#10B981" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Quick Action Links */}
      <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-semibold text-white">Next Recommended Diagnostic</div>
            <p className="text-xs text-[#9CA3AF] mt-0.5">
              {latestSimulation.failurePoints.summaryStatements[0]}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            to="/app/failure-points"
            className="px-3.5 py-2 rounded-lg bg-[#1A1F28] border border-white/[0.1] text-xs font-medium text-white hover:bg-[#232A36]"
          >
            Inspect Failure Points
          </Link>
          <Link
            to="/app/ai-assistant"
            className="px-3.5 py-2 rounded-lg bg-[#D4AF37] text-[#0B0D10] text-xs font-semibold hover:bg-[#E5C158]"
          >
            Ask AI Advisor
          </Link>
        </div>
      </div>
    </div>
  );
}
