import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, GitCompare, Play, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { aiApi, extractErrorMessage, simulationApi } from '../lib/api';
import { exportSimulationPdf, formatCurrency, formatDateTime, formatPct } from '../lib/format';
import type { FullSimulationBundle } from '../types';

interface SavedReportEntry {
  businessName: string;
  simulation: FullSimulationBundle;
}

export default function SavedReportsPage() {
  const { businesses, selectBusiness, runSimulation, simulating } = useAuth();
  const navigate = useNavigate();

  const [reports, setReports] = useState<SavedReportEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const loadReports = async () => {
    setLoading(true);
    try {
      const list = await simulationApi.listAllReports();
      setReports(list);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const toggleCompare = (simId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(simId)) return prev.filter((id) => id !== simId);
      if (prev.length >= 2) return [prev[1], simId];
      return [...prev, simId];
    });
  };

  const handleExportPdf = async (entry: SavedReportEntry) => {
    const biz = businesses.find((b) => b.id === entry.simulation.businessId);
    if (!biz) return;
    let aiAnalysis = null;
    try {
      const aiRes = await aiApi.getHistory(biz.id);
      aiAnalysis = aiRes.analysis;
    } catch {
      // Export without AI section if none generated yet
    }
    exportSimulationPdf(biz, entry.simulation, aiAnalysis);
  };

  const handleRerun = async (entry: SavedReportEntry) => {
    await selectBusiness(entry.simulation.businessId);
    await runSimulation({
      name: `${entry.simulation.name} (Rerun)`,
      inputsOverride: entry.simulation.inputs,
      confidenceOverride: entry.simulation.confidence,
    });
    await loadReports();
  };

  const handleDelete = async (simId: string) => {
    await simulationApi.deleteReport(simId);
    setCompareIds((prev) => prev.filter((id) => id !== simId));
    await loadReports();
  };

  const comparedA = reports.find((r) => r.simulation.id === compareIds[0]);
  const comparedB = reports.find((r) => r.simulation.id === compareIds[1]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-white">
          Saved Simulation Reports & History
        </h1>
        <p className="text-sm text-[#9CA3AF] mt-1">
          Revisit historical runs, select any two reports for side-by-side comparison, rerun assumptions, or export complete PDF dossiers.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs text-[#FCA5A5]">
          {error}
        </div>
      )}

      {/* Side-by-side Comparison Panel */}
      {comparedA && comparedB && (
        <div className="bg-[#12151B] border border-[#D4AF37]/40 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-white flex items-center gap-2">
              <GitCompare className="w-4 h-4 text-[#D4AF37]" />
              <span>Report Comparison</span>
            </h2>
            <button
              onClick={() => setCompareIds([])}
              className="text-xs text-[#9CA3AF] hover:text-white cursor-pointer"
            >
              Clear Selection
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-[#9CA3AF]">
                  <th className="py-2.5 pr-4">Metric</th>
                  <th className="py-2.5 px-4 text-right">{comparedA.simulation.name}</th>
                  <th className="py-2.5 px-4 text-right">{comparedB.simulation.name}</th>
                  <th className="py-2.5 pl-4 text-right">Delta (B - A)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] font-mono tabular-nums">
                <tr>
                  <td className="py-2.5 pr-4 font-sans text-[#D1D5DB]">Survival Probability</td>
                  <td className="py-2.5 px-4 text-right text-white">
                    {formatPct(comparedA.simulation.monteCarlo.survivalProbability)}
                  </td>
                  <td className="py-2.5 px-4 text-right text-white">
                    {formatPct(comparedB.simulation.monteCarlo.survivalProbability)}
                  </td>
                  <td className="py-2.5 pl-4 text-right text-[#D4AF37]">
                    {(
                      comparedB.simulation.monteCarlo.survivalProbability -
                      comparedA.simulation.monteCarlo.survivalProbability
                    ).toFixed(2)}
                    % pts
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-sans text-[#D1D5DB]">Monthly Operating Profit</td>
                  <td className="py-2.5 px-4 text-right text-white">
                    {formatCurrency(comparedA.simulation.financials.monthlyOperatingProfit)}
                  </td>
                  <td className="py-2.5 px-4 text-right text-white">
                    {formatCurrency(comparedB.simulation.financials.monthlyOperatingProfit)}
                  </td>
                  <td className="py-2.5 pl-4 text-right text-[#D4AF37]">
                    {formatCurrency(
                      comparedB.simulation.financials.monthlyOperatingProfit -
                        comparedA.simulation.financials.monthlyOperatingProfit
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-sans text-[#D1D5DB]">Median Ending Cash</td>
                  <td className="py-2.5 px-4 text-right text-white">
                    {formatCurrency(comparedA.simulation.monteCarlo.medianEndingCash)}
                  </td>
                  <td className="py-2.5 px-4 text-right text-white">
                    {formatCurrency(comparedB.simulation.monteCarlo.medianEndingCash)}
                  </td>
                  <td className="py-2.5 pl-4 text-right text-[#D4AF37]">
                    {formatCurrency(
                      comparedB.simulation.monteCarlo.medianEndingCash -
                        comparedA.simulation.monteCarlo.medianEndingCash
                    )}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-sans text-[#D1D5DB]">Break-Even Daily Orders</td>
                  <td className="py-2.5 px-4 text-right text-white">
                    {comparedA.simulation.financials.breakEvenDailyDemand ?? 'Unviable'}
                  </td>
                  <td className="py-2.5 px-4 text-right text-white">
                    {comparedB.simulation.financials.breakEvenDailyDemand ?? 'Unviable'}
                  </td>
                  <td className="py-2.5 pl-4 text-right text-[#9CA3AF]">—</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Reports List */}
      {loading ? (
        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-8 text-center text-xs text-[#9CA3AF]">
          Loading saved simulation reports...
        </div>
      ) : reports.length === 0 ? (
        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-10 text-center">
          <p className="text-sm text-[#9CA3AF] mb-4">No simulation reports saved yet.</p>
          <button
            onClick={() => navigate('/app/simulate')}
            className="px-4 py-2 rounded-lg bg-[#D4AF37] text-[#0B0D10] text-xs font-semibold cursor-pointer"
          >
            Run First Simulation
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map((entry) => {
            const sim = entry.simulation;
            const selectedForCompare = compareIds.includes(sim.id);
            return (
              <div
                key={sim.id}
                className={`bg-[#12151B] border rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                  selectedForCompare ? 'border-[#D4AF37]' : 'border-white/[0.08]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-base font-semibold text-white">
                      {sim.name}
                    </span>
                    <span className="text-xs text-[#9CA3AF]">· {entry.businessName}</span>
                  </div>
                  <div className="text-xs text-[#6B7280] flex flex-wrap gap-3">
                    <span>{formatDateTime(sim.createdAt)}</span>
                    <span>{sim.iterations.toLocaleString()} trials</span>
                    <span>{sim.durationMonths} months</span>
                    <span>Seed #{sim.seed}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-6 font-mono text-xs tabular-nums">
                  <div>
                    <div className="text-[11px] font-sans text-[#6B7280]">Survival</div>
                    <div
                      className={`font-semibold ${
                        sim.monteCarlo.survivalProbability >= 75
                          ? 'text-[#10B981]'
                          : sim.monteCarlo.survivalProbability >= 50
                          ? 'text-[#F59E0B]'
                          : 'text-[#EF4444]'
                      }`}
                    >
                      {formatPct(sim.monteCarlo.survivalProbability)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-sans text-[#6B7280]">Monthly Profit</div>
                    <div className="text-white">
                      {formatCurrency(sim.financials.monthlyOperatingProfit)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-sans text-[#6B7280]">Median End Cash</div>
                    <div className="text-[#D4AF37]">
                      {formatCurrency(sim.monteCarlo.medianEndingCash)}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    onClick={() => toggleCompare(sim.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      selectedForCompare
                        ? 'bg-[#D4AF37]/15 border-[#D4AF37] text-[#E5C158]'
                        : 'bg-[#1A1F28] border-white/[0.1] text-[#D1D5DB] hover:text-white'
                    }`}
                  >
                    {selectedForCompare ? 'Selected' : 'Compare'}
                  </button>
                  <button
                    disabled={simulating}
                    onClick={() => handleRerun(entry)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1A1F28] border border-white/[0.1] text-xs text-white hover:bg-[#232A36] cursor-pointer"
                  >
                    <Play className="w-3 h-3" />
                    <span>Rerun</span>
                  </button>
                  <button
                    onClick={() => handleExportPdf(entry)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#D4AF37] text-[#0B0D10] text-xs font-semibold hover:bg-[#E5C158] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>PDF</span>
                  </button>
                  <button
                    onClick={() => handleDelete(sim.id)}
                    className="p-1.5 rounded-lg text-[#6B7280] hover:text-[#EF4444] hover:bg-[#EF4444]/10 cursor-pointer"
                    aria-label="Delete report"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
