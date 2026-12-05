import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Plus } from 'lucide-react';
import EmptySimulationState from '../components/EmptySimulationState';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage, simulationApi } from '../lib/api';
import { formatCurrency, formatPct } from '../lib/format';
import type { ScenarioComparisonResult, ScenarioOutcome } from '../types';

export default function ScenarioComparisonPage() {
  const { selectedBusiness, latestSimulation } = useAuth();
  const [comparison, setComparison] = useState<ScenarioComparisonResult | null>(null);

  const [customName, setCustomName] = useState('Supply Spike + Promo');
  const [demandMult, setDemandMult] = useState(110);
  const [priceMult, setPriceMult] = useState(100);
  const [varMult, setVarMult] = useState(115);
  const [fixedMult, setFixedMult] = useState(105);
  const [growthDelta, setGrowthDelta] = useState(1);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setComparison(latestSimulation?.scenarios ?? null);
  }, [latestSimulation]);

  if (!selectedBusiness || !latestSimulation || !comparison) {
    return <EmptySimulationState />;
  }

  const allScenarios: ScenarioOutcome[] = [
    comparison.optimistic,
    comparison.baseline,
    comparison.pessimistic,
    ...(comparison.custom ?? []),
  ];

  const chartData = allScenarios.map((s) => ({
    name: s.name,
    Revenue: s.financials.monthlyRevenue,
    Profit: s.financials.monthlyOperatingProfit,
    Survival: s.monteCarlo.survivalProbability,
  }));

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const existingCustom = (comparison.custom ?? []).map((c) => ({
        name: c.name,
        demandMultiplier: c.inputs.expectedDailyOrders / Math.max(0.01, latestSimulation.inputs.expectedDailyOrders),
        priceMultiplier: c.inputs.sellingPrice / Math.max(0.01, latestSimulation.inputs.sellingPrice),
        variableCostMultiplier: 1,
        fixedCostMultiplier: 1,
        growthDelta: c.inputs.monthlyGrowthRate - latestSimulation.inputs.monthlyGrowthRate,
      }));
      const next = await simulationApi.customScenarios(selectedBusiness.id, [
        ...existingCustom,
        {
          name: customName.trim() || 'Custom Stress',
          demandMultiplier: demandMult / 100,
          priceMultiplier: priceMult / 100,
          variableCostMultiplier: varMult / 100,
          fixedCostMultiplier: fixedMult / 100,
          growthDelta: growthDelta / 100,
        },
      ]);
      setComparison(next);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-white">
          Scenario Comparison Engine
        </h1>
        <p className="text-sm text-[#9CA3AF] mt-1">
          Side-by-side comparison of Optimistic, Baseline, and Pessimistic conditions, plus custom stress-test scenarios.
        </p>
      </div>

      {/* Comparison Table */}
      <div className="bg-[#12151B] border border-white/[0.08] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs text-[#9CA3AF] bg-[#0E1116]">
                <th className="py-3.5 px-4 font-medium">Scenario</th>
                <th className="py-3.5 px-4 font-medium text-right">Monthly Revenue</th>
                <th className="py-3.5 px-4 font-medium text-right">Monthly Expenses</th>
                <th className="py-3.5 px-4 font-medium text-right">Operating Profit</th>
                <th className="py-3.5 px-4 font-medium text-right">Profit Margin</th>
                <th className="py-3.5 px-4 font-medium text-right">Median End Cash</th>
                <th className="py-3.5 px-4 font-medium text-right">MC Runway</th>
                <th className="py-3.5 px-4 font-medium text-right">Loss Prob.</th>
                <th className="py-3.5 px-4 font-medium text-right">Survival Prob.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-xs font-mono tabular-nums">
              {allScenarios.map((sc) => (
                <tr key={sc.id} className="hover:bg-white/[0.02]">
                  <td className="py-3 px-4 font-sans">
                    <div className="font-semibold text-white">{sc.label}</div>
                    <div className="text-[11px] text-[#6B7280] mt-0.5">
                      {sc.adjustmentsSummary.join(' · ')}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right text-white">
                    {formatCurrency(sc.financials.monthlyRevenue)}
                  </td>
                  <td className="py-3 px-4 text-right text-[#9CA3AF]">
                    {formatCurrency(sc.financials.monthlyTotalExpenses)}
                  </td>
                  <td
                    className={`py-3 px-4 text-right font-medium ${
                      sc.financials.monthlyOperatingProfit >= 0 ? 'text-[#10B981]' : 'text-[#EF4444]'
                    }`}
                  >
                    {formatCurrency(sc.financials.monthlyOperatingProfit)}
                  </td>
                  <td className="py-3 px-4 text-right text-[#D1D5DB]">
                    {formatPct(sc.financials.profitMarginPct)}
                  </td>
                  <td className="py-3 px-4 text-right text-[#D4AF37]">
                    {formatCurrency(sc.monteCarlo.medianEndingCash)}
                  </td>
                  <td className="py-3 px-4 text-right text-white">
                    {sc.monteCarlo.expectedRunwayMonths}m
                  </td>
                  <td className="py-3 px-4 text-right text-[#F59E0B]">
                    {formatPct(sc.monteCarlo.probabilityOfNegativeMonthlyProfit)}
                  </td>
                  <td
                    className={`py-3 px-4 text-right font-semibold ${
                      sc.monteCarlo.survivalProbability >= 75
                        ? 'text-[#10B981]'
                        : sc.monteCarlo.survivalProbability >= 50
                        ? 'text-[#F59E0B]'
                        : 'text-[#EF4444]'
                    }`}
                  >
                    {formatPct(sc.monteCarlo.survivalProbability)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <h2 className="text-sm font-semibold text-white mb-4">Monthly Operating Profit by Scenario</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F2430" />
                <XAxis dataKey="name" stroke="#6B7280" tick={{ fontSize: 11 }} />
                <YAxis stroke="#6B7280" tick={{ fontSize: 11 }} tickFormatter={(v) => formatCurrency(v, true)} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#141820', borderColor: '#2A303E', fontSize: 12 }}
                  formatter={(v) => formatCurrency(Number(v ?? 0))}
                />
                <Bar dataKey="Profit" fill="#D4AF37" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <h2 className="text-sm font-semibold text-white mb-4">Survival Probability Comparison</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F2430" />
                <XAxis dataKey="name" stroke="#6B7280" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} stroke="#6B7280" tick={{ fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#141820', borderColor: '#2A303E', fontSize: 12 }}
                  formatter={(v) => `${Number(v ?? 0)}%`}
                />
                <Bar dataKey="Survival" fill="#10B981" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Custom Scenario Builder */}
      <form
        onSubmit={handleAddCustom}
        className="bg-[#12151B] border border-white/[0.08] rounded-xl p-6 space-y-4"
      >
        <div>
          <h2 className="text-sm font-semibold text-white">Add Custom Scenario</h2>
          <p className="text-xs text-[#9CA3AF]">
            Simulate a custom macroeconomic, pricing, or cost shock alongside Optimistic, Baseline, and Pessimistic.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs text-[#FCA5A5]">
            {error}
          </div>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-4 items-end">
          <div className="lg:col-span-2">
            <label className="block text-xs text-[#9CA3AF] mb-1">Scenario Name</label>
            <input
              type="text"
              required
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div>
            <label className="block text-xs text-[#9CA3AF] mb-1">Demand (% of Base)</label>
            <input
              type="number"
              min={10}
              max={300}
              value={demandMult}
              onChange={(e) => setDemandMult(Number(e.target.value))}
              className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3 py-2 font-mono text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs text-[#9CA3AF] mb-1">Price (% of Base)</label>
            <input
              type="number"
              min={40}
              max={250}
              value={priceMult}
              onChange={(e) => setPriceMult(Number(e.target.value))}
              className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3 py-2 font-mono text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs text-[#9CA3AF] mb-1">Var. Cost (% Base)</label>
            <input
              type="number"
              min={40}
              max={250}
              value={varMult}
              onChange={(e) => setVarMult(Number(e.target.value))}
              className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3 py-2 font-mono text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs text-[#9CA3AF] mb-1">Fixed Cost (% Base)</label>
            <input
              type="number"
              min={40}
              max={250}
              value={fixedMult}
              onChange={(e) => setFixedMult(Number(e.target.value))}
              className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3 py-2 font-mono text-sm text-white"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-3 text-xs text-[#9CA3AF]">
            <span>Monthly Growth Lift (% pts):</span>
            <input
              type="number"
              min={-20}
              max={20}
              step={0.5}
              value={growthDelta}
              onChange={(e) => setGrowthDelta(Number(e.target.value))}
              className="w-20 bg-[#0B0D10] border border-white/[0.1] rounded-lg px-2 py-1 font-mono text-xs text-white"
            />
          </div>

          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#D4AF37] text-[#0B0D10] text-xs font-semibold hover:bg-[#E5C158] transition-colors cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{creating ? 'Simulating...' : 'Run Custom Scenario'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
