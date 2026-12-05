import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import EmptySimulationState from '../components/EmptySimulationState';
import { useAuth } from '../context/AuthContext';
import { simulationApi } from '../lib/api';
import { formatCurrency, formatPct } from '../lib/format';
import type { FailurePoints, FinancialMetrics } from '../types';

export default function FailurePointsPage() {
  const { selectedBusiness, latestSimulation } = useAuth();

  const [priceTest, setPriceTest] = useState(0);
  const [demandTest, setDemandTest] = useState(0);
  const [varCostMultiplier, setVarCostMultiplier] = useState(100);
  const [fixedMultiplier, setFixedMultiplier] = useState(100);

  const [liveFailure, setLiveFailure] = useState<FailurePoints | null>(null);
  const [liveFin, setLiveFin] = useState<FinancialMetrics | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (latestSimulation) {
      setPriceTest(latestSimulation.inputs.sellingPrice);
      setDemandTest(latestSimulation.inputs.expectedDailyOrders);
      setVarCostMultiplier(100);
      setFixedMultiplier(100);
      setLiveFailure(latestSimulation.failurePoints);
      setLiveFin(latestSimulation.financials);
    }
  }, [latestSimulation]);

  if (!selectedBusiness || !latestSimulation || !liveFailure || !liveFin) {
    return <EmptySimulationState />;
  }

  const runServerSensitivity = async (
    nextPrice: number,
    nextDemand: number,
    nextVarMult: number,
    nextFixedMult: number
  ) => {
    setLoading(true);
    try {
      const base = latestSimulation.inputs;
      const modified = {
        ...base,
        sellingPrice: nextPrice,
        expectedDailyOrders: nextDemand,
        rawMaterialCost: Number((base.rawMaterialCost * (nextVarMult / 100)).toFixed(2)),
        packagingCost: Number((base.packagingCost * (nextVarMult / 100)).toFixed(2)),
        deliveryCost: Number((base.deliveryCost * (nextVarMult / 100)).toFixed(2)),
        monthlyRent: Number((base.monthlyRent * (nextFixedMult / 100)).toFixed(2)),
        employeeSalaries: Number((base.employeeSalaries * (nextFixedMult / 100)).toFixed(2)),
        marketingExpenses: Number((base.marketingExpenses * (nextFixedMult / 100)).toFixed(2)),
      };
      const res = await simulationApi.sensitivity(selectedBusiness.id, modified);
      setLiveFailure(res.failurePoints);
      setLiveFin(res.financials);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-white">
          Failure Point Finder
        </h1>
        <p className="text-sm text-[#9CA3AF] mt-1">
          Exact analytical and numerical thresholds separating operating break-even, cash survival, and initial capital recovery.
        </p>
      </div>

      {/* Diagnostic Statements */}
      <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-6 space-y-2.5">
        <h2 className="text-sm font-semibold text-[#D4AF37]">Computed Failure Threshold Statements</h2>
        {liveFailure.summaryStatements.map((stmt, i) => (
          <p key={i} className="text-sm text-white leading-relaxed">
            • {stmt}
          </p>
        ))}
      </div>

      {/* 3 Distinct Threshold Tiers + Cost/Capital Thresholds */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="text-xs text-[#9CA3AF]">Operating Break-Even Demand</div>
          <div className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
            {liveFailure.breakEvenDailyDemand !== null
              ? `${liveFailure.breakEvenDailyDemand} / day`
              : 'Unviable'}
          </div>
          <div className="text-xs text-[#6B7280] mt-1">
            Drop tolerance: {liveFailure.demandDropToUnprofitablePct !== null ? `${liveFailure.demandDropToUnprofitablePct}%` : '0%'}
          </div>
        </div>

        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="text-xs text-[#9CA3AF]">Cash Survival Threshold</div>
          <div className="font-mono text-2xl font-semibold text-[#D4AF37] tabular-nums mt-1">
            {liveFailure.cashSurvivalDailyDemand !== null
              ? `${liveFailure.cashSurvivalDailyDemand} / day`
              : 'Unachievable'}
          </div>
          <div className="text-xs text-[#6B7280] mt-1">
            To stay solvent {latestSimulation.durationMonths}M
          </div>
        </div>

        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="text-xs text-[#9CA3AF]">Capital Recovery Demand</div>
          <div className="font-mono text-2xl font-semibold text-[#10B981] tabular-nums mt-1">
            {liveFailure.investmentRecoveryDailyDemand !== null
              ? `${liveFailure.investmentRecoveryDailyDemand} / day`
              : 'Above Cap'}
          </div>
          <div className="text-xs text-[#6B7280] mt-1">
            Full payback within {latestSimulation.durationMonths}M
          </div>
        </div>

        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="text-xs text-[#9CA3AF]">Min. Initial Capital Needed</div>
          <div className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
            {formatCurrency(liveFailure.minimumInitialCapitalRequired)}
          </div>
          <div className="text-xs text-[#6B7280] mt-1">
            Current equity: {formatCurrency(latestSimulation.inputs.initialCapital)}
          </div>
        </div>

        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="text-xs text-[#9CA3AF]">Min. Viable Selling Price</div>
          <div className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
            {formatCurrency(liveFailure.minimumViableSellingPrice)}
          </div>
          <div className="text-xs text-[#6B7280] mt-1">
            Cash survival price: {formatCurrency(liveFailure.cashSurvivalSellingPrice)}
          </div>
        </div>

        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="text-xs text-[#9CA3AF]">Max Affordable Variable Cost</div>
          <div className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
            {formatCurrency(liveFailure.maximumAffordableVariableCost)}
          </div>
          <div className="text-xs text-[#6B7280] mt-1">
            Current: {formatCurrency(liveFin.variableCostPerUnit)}/unit
          </div>
        </div>

        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="text-xs text-[#9CA3AF]">Max Tolerable Fixed Expenses</div>
          <div className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
            {formatCurrency(liveFailure.maximumTolerableFixedExpenses)}
          </div>
          <div className="text-xs text-[#6B7280] mt-1">
            Current: {formatCurrency(liveFin.monthlyFixedExpenses)}/mo
          </div>
        </div>

        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="text-xs text-[#9CA3AF]">Cost Inflation Buffer</div>
          <div className="font-mono text-2xl font-semibold text-[#F59E0B] tabular-nums mt-1">
            {liveFailure.costIncreaseToUnprofitablePct !== null
              ? `+${formatPct(liveFailure.costIncreaseToUnprofitablePct)}`
              : '0.0%'}
          </div>
          <div className="text-xs text-[#6B7280] mt-1">
            Before operating profit turns negative
          </div>
        </div>
      </div>

      {/* Interactive Stress Sandbox (Server Computed) */}
      <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-white">Interactive Failure Threshold Explorer</h2>
            <p className="text-xs text-[#9CA3AF]">
              Adjust assumptions to recompute breaking thresholds via backend numerical search.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const b = latestSimulation.inputs;
              setPriceTest(b.sellingPrice);
              setDemandTest(b.expectedDailyOrders);
              setVarCostMultiplier(100);
              setFixedMultiplier(100);
              setLiveFailure(latestSimulation.failurePoints);
              setLiveFin(latestSimulation.financials);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1A1F28] border border-white/[0.1] text-xs text-white hover:bg-[#232A36] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset to Baseline</span>
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-[#D1D5DB]">Selling Price</span>
              <span className="font-mono text-white tabular-nums">{formatCurrency(priceTest)}</span>
            </div>
            <input
              type="range"
              min={Math.max(1, Math.round(latestSimulation.inputs.sellingPrice * 0.4))}
              max={Math.max(20, Math.round(latestSimulation.inputs.sellingPrice * 2))}
              step={0.5}
              value={priceTest}
              onChange={(e) => {
                const v = Number(e.target.value);
                setPriceTest(v);
                runServerSensitivity(v, demandTest, varCostMultiplier, fixedMultiplier);
              }}
              className="w-full accent-[#D4AF37] cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-[#D1D5DB]">Daily Demand</span>
              <span className="font-mono text-white tabular-nums">{demandTest} orders/day</span>
            </div>
            <input
              type="range"
              min={0}
              max={Math.max(50, Math.round(latestSimulation.inputs.expectedDailyOrders * 2.5))}
              step={1}
              value={demandTest}
              onChange={(e) => {
                const v = Number(e.target.value);
                setDemandTest(v);
                runServerSensitivity(priceTest, v, varCostMultiplier, fixedMultiplier);
              }}
              className="w-full accent-[#D4AF37] cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-[#D1D5DB]">Variable Cost Level</span>
              <span className="font-mono text-white tabular-nums">{varCostMultiplier}%</span>
            </div>
            <input
              type="range"
              min={50}
              max={180}
              step={5}
              value={varCostMultiplier}
              onChange={(e) => {
                const v = Number(e.target.value);
                setVarCostMultiplier(v);
                runServerSensitivity(priceTest, demandTest, v, fixedMultiplier);
              }}
              className="w-full accent-[#D4AF37] cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-[#D1D5DB]">Fixed Expense Level</span>
              <span className="font-mono text-white tabular-nums">{fixedMultiplier}%</span>
            </div>
            <input
              type="range"
              min={50}
              max={180}
              step={5}
              value={fixedMultiplier}
              onChange={(e) => {
                const v = Number(e.target.value);
                setFixedMultiplier(v);
                runServerSensitivity(priceTest, demandTest, varCostMultiplier, v);
              }}
              className="w-full accent-[#D4AF37] cursor-pointer"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-4 text-xs">
          <div>
            Resulting Monthly Operating Profit:{' '}
            <span
              className={`font-mono font-semibold ${
                liveFin.monthlyOperatingProfit >= 0 ? 'text-[#10B981]' : 'text-[#EF4444]'
              }`}
            >
              {formatCurrency(liveFin.monthlyOperatingProfit)}
            </span>
          </div>
          <div>
            Ending Cash ({latestSimulation.durationMonths}M):{' '}
            <span
              className={`font-mono font-semibold ${
                liveFin.endingCashBalance > 0 ? 'text-[#D4AF37]' : 'text-[#EF4444]'
              }`}
            >
              {formatCurrency(liveFin.endingCashBalance)}
            </span>
          </div>
          {loading && <span className="text-[#9CA3AF]">Recalculating thresholds...</span>}
        </div>
      </div>
    </div>
  );
}
