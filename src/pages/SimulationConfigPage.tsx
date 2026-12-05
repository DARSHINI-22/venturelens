import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, RefreshCw } from 'lucide-react';
import EmptySimulationState from '../components/EmptySimulationState';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../lib/api';

const ITERATION_CHOICES = [1000, 5000, 10000, 20000];

export default function SimulationConfigPage() {
  const { selectedBusiness, assumptions, runSimulation, simulating } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [durationMonths, setDurationMonths] = useState(12);
  const [iterations, setIterations] = useState(5000);
  const [demandVol, setDemandVol] = useState(22);
  const [costVol, setCostVol] = useState(10);
  const [priceVol, setPriceVol] = useState(4);
  const [growthVol, setGrowthVol] = useState(2);
  const [seed, setSeed] = useState(42026);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (assumptions) {
      setDurationMonths(assumptions.simulationDurationMonths);
      setIterations(assumptions.iterations);
      setDemandVol(Math.round(assumptions.demandVolatility * 100));
      setCostVol(Math.round(assumptions.costVolatility * 100));
      setPriceVol(Math.round(assumptions.priceVolatility * 100));
      setGrowthVol(Math.round(assumptions.growthVolatility * 100));
      setSeed(assumptions.randomSeed);
    }
  }, [assumptions]);

  if (!selectedBusiness || !assumptions) {
    return <EmptySimulationState />;
  }

  const handleRun = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await runSimulation({
        name: name.trim() || undefined,
        inputsOverride: {
          simulationDurationMonths: durationMonths,
          iterations,
          demandVolatility: demandVol / 100,
          costVolatility: costVol / 100,
          priceVolatility: priceVol / 100,
          growthVolatility: growthVol / 100,
          randomSeed: seed,
        },
      });
      navigate('/app/survival');
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-white">
          Monte Carlo Simulation Configuration
        </h1>
        <p className="text-sm text-[#9CA3AF] mt-1">
          Configure horizon, stochastic trial count, correlated market volatilities, and reproducibility seed for{' '}
          <span className="text-white font-medium">{selectedBusiness.name}</span>.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs text-[#FCA5A5]">
          {error}
        </div>
      )}

      <form
        onSubmit={handleRun}
        className="bg-[#12151B] border border-white/[0.08] rounded-xl p-6 sm:p-8 space-y-6"
      >
        <div className="grid sm:grid-cols-2 gap-6">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
              Simulation Label (Optional)
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={`${selectedBusiness.name} Stress Test (${iterations.toLocaleString()} trials)`}
              className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-[#6B7280] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#D1D5DB] mb-2">
              Monte Carlo Iterations
            </label>
            <div className="grid grid-cols-4 gap-2">
              {ITERATION_CHOICES.map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setIterations(count)}
                  className={`py-2 px-2 rounded-lg font-mono text-xs font-medium border transition-colors cursor-pointer ${
                    iterations === count
                      ? 'bg-[#D4AF37]/15 border-[#D4AF37] text-[#E5C158]'
                      : 'bg-[#0B0D10] border-white/[0.1] text-[#9CA3AF] hover:text-white'
                  }`}
                >
                  {count.toLocaleString()}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-2">
              <span className="font-medium text-[#D1D5DB]">Simulation Horizon</span>
              <span className="font-mono text-[#D4AF37] tabular-nums">{durationMonths} months</span>
            </div>
            <input
              type="range"
              min={6}
              max={36}
              step={1}
              value={durationMonths}
              onChange={(e) => setDurationMonths(Number(e.target.value))}
              className="w-full accent-[#D4AF37] cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-[#6B7280] mt-1">
              <span>6 months</span>
              <span>24 months</span>
              <span>36 months</span>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-white/[0.08]">
          <h2 className="text-sm font-semibold text-white mb-4">
            Stochastic Volatility Parameters (Standard Deviations)
          </h2>
          <div className="grid sm:grid-cols-2 gap-6">
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-[#D1D5DB]">Demand Volatility (σ)</span>
                <span className="font-mono text-white tabular-nums">±{demandVol}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                value={demandVol}
                onChange={(e) => setDemandVol(Number(e.target.value))}
                className="w-full accent-[#D4AF37] cursor-pointer"
              />
              <p className="text-[11px] text-[#6B7280] mt-1">
                Correlated positively with marketing variance (ρ = 0.45).
              </p>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-[#D1D5DB]">Variable & Supply Cost Volatility (σ)</span>
                <span className="font-mono text-white tabular-nums">±{costVol}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={45}
                value={costVol}
                onChange={(e) => setCostVol(Number(e.target.value))}
                className="w-full accent-[#D4AF37] cursor-pointer"
              />
              <p className="text-[11px] text-[#6B7280] mt-1">
                Models supplier inflation shocks across COGS and overhead.
              </p>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-[#D1D5DB]">Realized Selling Price Volatility (σ)</span>
                <span className="font-mono text-white tabular-nums">±{priceVol}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={25}
                value={priceVol}
                onChange={(e) => setPriceVol(Number(e.target.value))}
                className="w-full accent-[#D4AF37] cursor-pointer"
              />
              <p className="text-[11px] text-[#6B7280] mt-1">
                Captures discounting and product mix variance with demand elasticity.
              </p>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-[#D1D5DB]">Monthly Growth Uncertainty (σ)</span>
                <span className="font-mono text-white tabular-nums">±{growthVol}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={15}
                value={growthVol}
                onChange={(e) => setGrowthVol(Number(e.target.value))}
                className="w-full accent-[#D4AF37] cursor-pointer"
              />
              <p className="text-[11px] text-[#6B7280] mt-1">
                Trial-level uncertainty around compounded monthly demand trajectory.
              </p>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <label className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
              Reproducible Random Seed
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={2147483647}
                value={seed}
                onChange={(e) => setSeed(Number(e.target.value) || 42026)}
                className="w-40 bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3 py-2 font-mono text-sm text-white tabular-nums focus:outline-none focus:border-[#D4AF37]"
              />
              <button
                type="button"
                onClick={() => setSeed(Math.floor(10000 + Math.random() * 89999))}
                className="p-2 rounded-lg bg-[#1A1F28] border border-white/[0.1] text-[#9CA3AF] hover:text-white cursor-pointer"
                title="Generate random seed"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={simulating}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#D4AF37] text-[#0B0D10] text-sm font-semibold hover:bg-[#E5C158] transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Play className="w-4 h-4" />
            <span>{simulating ? 'Executing Trials...' : 'Run Monte Carlo Simulation'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
