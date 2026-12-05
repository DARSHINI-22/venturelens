import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import EmptySimulationState from '../components/EmptySimulationState';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatPct } from '../lib/format';

export default function SurvivalAnalysisPage() {
  const { selectedBusiness, latestSimulation } = useAuth();

  if (!selectedBusiness || !latestSimulation) {
    return <EmptySimulationState />;
  }

  const { survival, monteCarlo } = latestSimulation;

  const badgeTone =
    survival.classification === 'Strong Survival Outlook'
      ? 'text-[#10B981] border-[#10B981]/30 bg-[#10B981]/10'
      : survival.classification === 'Moderate Risk'
      ? 'text-[#F59E0B] border-[#F59E0B]/30 bg-[#F59E0B]/10'
      : 'text-[#EF4444] border-[#EF4444]/30 bg-[#EF4444]/10';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-white">
          Business Survival Predictor
        </h1>
        <p className="text-sm text-[#9CA3AF] mt-1">
          Quantitative classification and stochastic liquidity distributions across {monteCarlo.iterations.toLocaleString()} simulated paths.
        </p>
      </div>

      {/* Classification Banner */}
      <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs text-[#9CA3AF] mb-1">Quantitative Survival Rating</div>
            <div className={`inline-block px-3.5 py-1.5 rounded-lg border text-base font-semibold ${badgeTone}`}>
              {survival.classification}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-[#9CA3AF]">Capital Adequacy Ratio</div>
            <div className="font-mono text-2xl font-semibold text-white tabular-nums">
              {survival.capitalAdequacyRatio}x
            </div>
            <div className="text-xs text-[#6B7280]">vs. 6-month fixed overhead</div>
          </div>
        </div>

        <p className="text-sm text-[#D1D5DB] leading-relaxed">{survival.explanation}</p>

        <div className="pt-3 border-t border-white/[0.06]">
          <div className="text-xs font-medium text-[#D4AF37] mb-2">Triggered Classification Rules</div>
          <ul className="space-y-1.5 text-xs text-[#9CA3AF]">
            {survival.triggeredRules.map((r, i) => (
              <li key={i}>• {r}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Distinct Risk Metrics */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="text-xs text-[#9CA3AF]">Survival Probability</div>
          <div className="font-mono text-2xl font-semibold text-[#10B981] tabular-nums mt-1">
            {formatPct(monteCarlo.survivalProbability)}
          </div>
          <div className="text-xs text-[#6B7280] mt-1">
            Trials finishing {monteCarlo.durationMonths}M with cash &gt; $0
          </div>
        </div>

        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="text-xs text-[#9CA3AF]">Cash Depletion Risk</div>
          <div className="font-mono text-2xl font-semibold text-[#EF4444] tabular-nums mt-1">
            {formatPct(monteCarlo.probabilityOfCashDepletion)}
          </div>
          <div className="text-xs text-[#6B7280] mt-1">
            Trials hitting insolvency at any month
          </div>
        </div>

        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="text-xs text-[#9CA3AF]">Monthly Operating Loss Prob.</div>
          <div className="font-mono text-2xl font-semibold text-[#F59E0B] tabular-nums mt-1">
            {formatPct(monteCarlo.probabilityOfNegativeMonthlyProfit)}
          </div>
          <div className="text-xs text-[#6B7280] mt-1">
            Distinct from cash depletion risk
          </div>
        </div>

        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="text-xs text-[#9CA3AF]">Median Ending Cash</div>
          <div className="font-mono text-2xl font-semibold text-[#D4AF37] tabular-nums mt-1">
            {formatCurrency(monteCarlo.medianEndingCash)}
          </div>
          <div className="text-xs text-[#6B7280] mt-1">
            P10: {formatCurrency(monteCarlo.p10EndingCash, true)} · P90: {formatCurrency(monteCarlo.p90EndingCash, true)}
          </div>
        </div>
      </div>

      {/* Distribution Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <h2 className="text-sm font-semibold text-white mb-1">Runway & Solvency Distribution</h2>
          <p className="text-xs text-[#9CA3AF] mb-4">Share of simulated trials by survival duration</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monteCarlo.runwayDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F2430" />
                <XAxis dataKey="bucket" stroke="#6B7280" tick={{ fontSize: 11 }} />
                <YAxis stroke="#6B7280" tick={{ fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#141820', borderColor: '#2A303E', fontSize: 12 }}
                  formatter={(v) => `${Number(v ?? 0)}% of trials`}
                />
                <Bar dataKey="pct" name="Trials" fill="#10B981" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <h2 className="text-sm font-semibold text-white mb-1">Monthly Revenue Distribution</h2>
          <p className="text-xs text-[#9CA3AF] mb-4">
            Mean: {formatCurrency(monteCarlo.averageMonthlyRevenue)} · Median: {formatCurrency(monteCarlo.medianMonthlyRevenue)}
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monteCarlo.revenueDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F2430" />
                <XAxis dataKey="label" stroke="#6B7280" tick={{ fontSize: 10 }} />
                <YAxis stroke="#6B7280" tick={{ fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#141820', borderColor: '#2A303E', fontSize: 12 }}
                  formatter={(v) => `${Number(v ?? 0)}% of trials`}
                />
                <Bar dataKey="pct" name="Trials" fill="#D4AF37" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Main Risk Factors & Model Assumptions */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-6 space-y-3">
          <h2 className="text-sm font-semibold text-white">Primary Identified Risk Factors</h2>
          {survival.mainRiskFactors.length === 0 ? (
            <p className="text-xs text-[#10B981]">
              No severe structural financial risk flags detected at current settings.
            </p>
          ) : (
            <div className="space-y-3">
              {survival.mainRiskFactors.map((rf, idx) => (
                <div key={idx} className="p-3.5 rounded-lg bg-[#0E1116] border border-white/[0.06]">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-semibold text-white">{rf.factor}</span>
                    <span
                      className={`text-[11px] font-medium ${
                        rf.severity === 'critical'
                          ? 'text-[#EF4444]'
                          : rf.severity === 'high'
                          ? 'text-[#F59E0B]'
                          : 'text-[#9CA3AF]'
                      }`}
                    >
                      {rf.severity.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-xs text-[#9CA3AF]">{rf.detail}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-6 space-y-3">
          <h2 className="text-sm font-semibold text-white">Stochastic Model Assumptions</h2>
          <ul className="space-y-2 text-xs text-[#9CA3AF]">
            {monteCarlo.distributionNotes.map((note, idx) => (
              <li key={idx}>• {note}</li>
            ))}
          </ul>
          <p className="text-xs text-[#6B7280] pt-3 border-t border-white/[0.06]">
            {survival.disclaimer}
          </p>
        </div>
      </div>
    </div>
  );
}
