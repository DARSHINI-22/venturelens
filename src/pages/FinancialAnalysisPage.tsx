import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import EmptySimulationState from '../components/EmptySimulationState';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatPct } from '../lib/format';

export default function FinancialAnalysisPage() {
  const { selectedBusiness, latestSimulation } = useAuth();

  if (!selectedBusiness || !latestSimulation) {
    return <EmptySimulationState />;
  }

  const { financials, inputs } = latestSimulation;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-white">
          Financial Analysis & Unit Economics
        </h1>
        <p className="text-sm text-[#9CA3AF] mt-1">
          Deterministic operating ledger, contribution margins, break-even thresholds, and capital recovery timeline for {selectedBusiness.name}.
        </p>
      </div>

      {/* Unit Economics & Liquidity Summary */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="text-xs text-[#9CA3AF]">Selling Price / Unit</div>
          <div className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
            {formatCurrency(inputs.sellingPrice)}
          </div>
          <div className="text-xs text-[#6B7280] mt-1">
            Variable Cost: {formatCurrency(financials.variableCostPerUnit)}/unit
          </div>
        </div>

        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="text-xs text-[#9CA3AF]">Contribution Margin / Unit</div>
          <div
            className={`font-mono text-2xl font-semibold tabular-nums mt-1 ${
              financials.contributionMarginPerUnit > 0 ? 'text-[#10B981]' : 'text-[#EF4444]'
            }`}
          >
            {formatCurrency(financials.contributionMarginPerUnit)}
          </div>
          <div className="text-xs text-[#6B7280] mt-1">
            Margin Ratio: {formatPct(financials.contributionMarginRatio * 100)}
          </div>
        </div>

        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="text-xs text-[#9CA3AF]">Operating Break-Even</div>
          <div className="font-mono text-2xl font-semibold text-[#D4AF37] tabular-nums mt-1">
            {financials.breakEvenDailyDemand !== null
              ? `${financials.breakEvenDailyDemand} orders/day`
              : 'Unviable'}
          </div>
          <div className="text-xs text-[#6B7280] mt-1">
            {financials.breakEvenMonthlyUnits !== null
              ? `${Math.ceil(financials.breakEvenMonthlyUnits).toLocaleString()} units/month`
              : 'Requires positive unit margin'}
          </div>
        </div>

        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="text-xs text-[#9CA3AF]">Initial Capital Recovery</div>
          <div className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
            {financials.initialInvestmentRecoveryMonths !== null
              ? `Month ${financials.initialInvestmentRecoveryMonths}`
              : 'Not within horizon'}
          </div>
          <div className="text-xs text-[#6B7280] mt-1">
            Distinct from monthly operating break-even
          </div>
        </div>
      </div>

      {/* Deterministic Cash Balance & Cumulative Profit Chart */}
      <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-6">
        <h2 className="text-sm font-semibold text-white mb-1">
          Baseline Cash Balance & Cumulative Operating Profit
        </h2>
        <p className="text-xs text-[#9CA3AF] mb-4">
          Incorporates {formatPct(inputs.monthlyGrowthRate * 100)} monthly growth and capacity caps ({financials.effectiveDailyDemand} / {financials.unconstrainedDailyDemand} orders/day fulfilled in M1).
        </p>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={financials.monthlyProjections}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1F2430" />
              <XAxis dataKey="month" stroke="#6B7280" tick={{ fontSize: 11 }} tickFormatter={(v) => `M${v}`} />
              <YAxis stroke="#6B7280" tick={{ fontSize: 11 }} tickFormatter={(v) => formatCurrency(v, true)} />
              <Tooltip
                contentStyle={{ backgroundColor: '#141820', borderColor: '#2A303E', fontSize: 12 }}
                formatter={(v) => formatCurrency(Number(v ?? 0))}
              />
              <Area type="monotone" dataKey="cashBalance" name="Cash Balance" stroke="#D4AF37" fill="#D4AF37" fillOpacity={0.18} strokeWidth={2} />
              <Area type="monotone" dataKey="cumulativeProfit" name="Cumulative Profit" stroke="#10B981" fill="#10B981" fillOpacity={0.12} strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Month-by-Month Ledger Table */}
      <div className="bg-[#12151B] border border-white/[0.08] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.08]">
          <h2 className="text-sm font-semibold text-white">Projected Monthly Income & Cash Ledger</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs text-[#9CA3AF] bg-[#0E1116]">
                <th className="py-3 px-4 font-medium">Month</th>
                <th className="py-3 px-4 font-medium text-right">Daily Orders</th>
                <th className="py-3 px-4 font-medium text-right">Revenue</th>
                <th className="py-3 px-4 font-medium text-right">Variable Cost</th>
                <th className="py-3 px-4 font-medium text-right">Fixed Cost</th>
                <th className="py-3 px-4 font-medium text-right">Operating Profit</th>
                <th className="py-3 px-4 font-medium text-right">Cash Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-xs font-mono tabular-nums">
              {financials.monthlyProjections.map((row) => (
                <tr key={row.month} className="hover:bg-white/[0.02]">
                  <td className="py-2.5 px-4 text-white font-sans font-medium">
                    Month {row.month}
                    {row.initialCapitalRecovered ? ' · Payback' : ''}
                  </td>
                  <td className="py-2.5 px-4 text-right text-[#D1D5DB]">
                    {row.effectiveDailyDemand.toFixed(1)}
                  </td>
                  <td className="py-2.5 px-4 text-right text-white">
                    {formatCurrency(row.monthlyRevenue)}
                  </td>
                  <td className="py-2.5 px-4 text-right text-[#9CA3AF]">
                    {formatCurrency(row.monthlyVariableCost)}
                  </td>
                  <td className="py-2.5 px-4 text-right text-[#9CA3AF]">
                    {formatCurrency(row.monthlyFixedExpenses)}
                  </td>
                  <td
                    className={`py-2.5 px-4 text-right font-medium ${
                      row.monthlyOperatingProfit >= 0 ? 'text-[#10B981]' : 'text-[#EF4444]'
                    }`}
                  >
                    {formatCurrency(row.monthlyOperatingProfit)}
                  </td>
                  <td
                    className={`py-2.5 px-4 text-right font-medium ${
                      row.cashBalance > 0 ? 'text-[#D4AF37]' : 'text-[#EF4444]'
                    }`}
                  >
                    {formatCurrency(row.cashBalance)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
