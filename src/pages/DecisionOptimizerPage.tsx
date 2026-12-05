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
import { Play } from 'lucide-react';
import EmptySimulationState from '../components/EmptySimulationState';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage, simulationApi } from '../lib/api';
import { formatCurrency, formatPct } from '../lib/format';
import type { DecisionOptionResult } from '../types';

export default function DecisionOptimizerPage() {
  const { selectedBusiness, latestSimulation } = useAuth();
  const [objective, setObjective] = useState<'survival' | 'profit' | 'runway'>('survival');
  const [results, setResults] = useState<DecisionOptionResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Custom strategy inputs
  const [customLabel, setCustomLabel] = useState('Combined +8% Price & -10% COGS');
  const [priceDeltaPct, setPriceDeltaPct] = useState(8);
  const [demandDeltaPct, setDemandDeltaPct] = useState(0);
  const [varCostDeltaPct, setVarCostDeltaPct] = useState(-10);
  const [fixedCostDeltaPct, setFixedCostDeltaPct] = useState(0);
  const [capitalDelta, setCapitalDelta] = useState(0);
  const [capacityDeltaPct, setCapacityDeltaPct] = useState(0);

  const runOptimization = async (withCustom = false) => {
    if (!selectedBusiness) return;
    setLoading(true);
    setError(null);
    try {
      const res = await simulationApi.optimize(selectedBusiness.id, {
        objective,
        customOption: withCustom
          ? {
              label: customLabel,
              priceDeltaPct,
              demandDeltaPct,
              varCostDeltaPct,
              fixedCostDeltaPct,
              capitalDelta,
              capacityDeltaPct,
            }
          : undefined,
      });
      setResults(res.results);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedBusiness && latestSimulation) {
      runOptimization(false);
    }
  }, [selectedBusiness?.id, latestSimulation?.id, objective]);

  if (!selectedBusiness || !latestSimulation) {
    return <EmptySimulationState />;
  }

  const chartData = results.map((r) => ({
    name: r.label.length > 22 ? r.label.slice(0, 22) + '…' : r.label,
    SurvivalGain: r.survivalDelta,
    ProfitGain: r.profitDelta,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-white">
            Decision Optimizer
          </h1>
          <p className="text-sm text-[#9CA3AF] mt-1">
            Tests strategic changes against your baseline using identical Monte Carlo seeds and ranks them by your selected objective.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#12151B] border border-white/[0.08] rounded-lg shrink-0">
          {(
            [
              { id: 'survival', label: 'Maximize Survival' },
              { id: 'profit', label: 'Maximize Profit' },
              { id: 'runway', label: 'Extend Runway' },
            ] as const
          ).map((obj) => (
            <button
              key={obj.id}
              onClick={() => setObjective(obj.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                objective === obj.id
                  ? 'bg-[#D4AF37] text-[#0B0D10] font-semibold'
                  : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              {obj.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs text-[#FCA5A5]">
          {error}
        </div>
      )}

      {/* Ranked Impact Table */}
      <div className="bg-[#12151B] border border-white/[0.08] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">
            Strategic Levers Ranked by Objective ({objective.toUpperCase()})
          </h2>
          {loading && <span className="text-xs text-[#D4AF37]">Running comparative simulations...</span>}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs text-[#9CA3AF] bg-[#0E1116]">
                <th className="py-3 px-4 font-medium">Decision Strategy</th>
                <th className="py-3 px-4 font-medium text-right">New Survival</th>
                <th className="py-3 px-4 font-medium text-right">Survival Δ</th>
                <th className="py-3 px-4 font-medium text-right">New Monthly Profit</th>
                <th className="py-3 px-4 font-medium text-right">Profit Δ</th>
                <th className="py-3 px-4 font-medium text-right">Loss Prob Δ</th>
                <th className="py-3 px-4 font-medium text-right">Runway Δ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-xs font-mono tabular-nums">
              {results.map((r, idx) => (
                <tr key={r.id} className="hover:bg-white/[0.02]">
                  <td className="py-3 px-4 font-sans">
                    <div className="font-semibold text-white">
                      {idx + 1}. {r.label}
                    </div>
                    <div className="text-[11px] text-[#6B7280] mt-0.5">{r.changesSummary}</div>
                  </td>
                  <td className="py-3 px-4 text-right text-white">
                    {formatPct(r.newSurvival)}
                  </td>
                  <td
                    className={`py-3 px-4 text-right font-semibold ${
                      r.survivalDelta > 0
                        ? 'text-[#10B981]'
                        : r.survivalDelta < 0
                        ? 'text-[#EF4444]'
                        : 'text-[#9CA3AF]'
                    }`}
                  >
                    {r.survivalDelta > 0 ? '+' : ''}
                    {formatPct(r.survivalDelta)}
                  </td>
                  <td className="py-3 px-4 text-right text-white">
                    {formatCurrency(r.newProfit)}
                  </td>
                  <td
                    className={`py-3 px-4 text-right font-semibold ${
                      r.profitDelta > 0
                        ? 'text-[#10B981]'
                        : r.profitDelta < 0
                        ? 'text-[#EF4444]'
                        : 'text-[#9CA3AF]'
                    }`}
                  >
                    {r.profitDelta > 0 ? '+' : ''}
                    {formatCurrency(r.profitDelta)}
                  </td>
                  <td
                    className={`py-3 px-4 text-right ${
                      r.lossProbDelta < 0
                        ? 'text-[#10B981]'
                        : r.lossProbDelta > 0
                        ? 'text-[#EF4444]'
                        : 'text-[#9CA3AF]'
                    }`}
                  >
                    {r.lossProbDelta > 0 ? '+' : ''}
                    {formatPct(r.lossProbDelta)}
                  </td>
                  <td className="py-3 px-4 text-right text-[#D4AF37]">
                    {r.runwayDelta > 0 ? '+' : ''}
                    {r.runwayDelta.toFixed(2)}m
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Survival Delta Chart */}
      <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-6">
        <h2 className="text-sm font-semibold text-white mb-4">
          Survival Probability Gain vs. Baseline (% points)
        </h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1F2430" />
              <XAxis dataKey="name" stroke="#6B7280" tick={{ fontSize: 10 }} />
              <YAxis stroke="#6B7280" tick={{ fontSize: 11 }} tickFormatter={(v) => `${v > 0 ? '+' : ''}${v}%`} />
              <Tooltip
                contentStyle={{ backgroundColor: '#141820', borderColor: '#2A303E', fontSize: 12 }}
                formatter={(v) => `${Number(v ?? 0) > 0 ? '+' : ''}${Number(v ?? 0)}% pts`}
              />
              <Bar dataKey="SurvivalGain" name="Survival Gain" fill="#10B981" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Custom Multi-Lever Tester */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runOptimization(true);
        }}
        className="bg-[#12151B] border border-white/[0.08] rounded-xl p-6 space-y-4"
      >
        <div>
          <h2 className="text-sm font-semibold text-white">Test Custom Combined Strategy</h2>
          <p className="text-xs text-[#9CA3AF]">
            Combine multiple adjustments simultaneously and benchmark them in the ranking table above.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs text-[#9CA3AF] mb-1">Strategy Label</label>
            <input
              type="text"
              required
              value={customLabel}
              onChange={(e) => setCustomLabel(e.target.value)}
              className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-[#9CA3AF] mb-1">Price Change (%)</label>
            <input
              type="number"
              value={priceDeltaPct}
              onChange={(e) => setPriceDeltaPct(Number(e.target.value))}
              className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3 py-2 font-mono text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-[#9CA3AF] mb-1">Demand Change (%)</label>
            <input
              type="number"
              value={demandDeltaPct}
              onChange={(e) => setDemandDeltaPct(Number(e.target.value))}
              className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3 py-2 font-mono text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-[#9CA3AF] mb-1">Variable Cost Change (%)</label>
            <input
              type="number"
              value={varCostDeltaPct}
              onChange={(e) => setVarCostDeltaPct(Number(e.target.value))}
              className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3 py-2 font-mono text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-[#9CA3AF] mb-1">Fixed Cost Change (%)</label>
            <input
              type="number"
              value={fixedCostDeltaPct}
              onChange={(e) => setFixedCostDeltaPct(Number(e.target.value))}
              className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3 py-2 font-mono text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-[#9CA3AF] mb-1">Additional Capital ($)</label>
            <input
              type="number"
              value={capitalDelta}
              onChange={(e) => setCapitalDelta(Number(e.target.value))}
              className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3 py-2 font-mono text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-[#9CA3AF] mb-1">Capacity Expansion (%)</label>
            <input
              type="number"
              value={capacityDeltaPct}
              onChange={(e) => setCapacityDeltaPct(Number(e.target.value))}
              className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3 py-2 font-mono text-sm text-white"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#D4AF37] text-[#0B0D10] text-xs font-semibold hover:bg-[#E5C158] cursor-pointer disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{loading ? 'Testing Strategy...' : 'Test & Rank Custom Strategy'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
