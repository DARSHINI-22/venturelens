import { Play, Plus, SlidersHorizontal } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function EmptySimulationState({
  title = 'No Simulation Data Available',
  description = 'Configure your startup assumptions and run a Monte Carlo simulation to populate financial projections, survival probabilities, and risk thresholds.',
}: {
  title?: string;
  description?: string;
}) {
  const { selectedBusiness, runSimulation, simulating } = useAuth();
  const navigate = useNavigate();

  if (!selectedBusiness) {
    return (
      <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-10 text-center max-w-2xl mx-auto my-8">
        <h2 className="font-display text-xl font-semibold text-white mb-2">
          Create Your First Business Profile
        </h2>
        <p className="text-sm text-[#9CA3AF] mb-6 leading-relaxed">
          Start by defining your venture profile, revenue model, and cost structure so VentureLens can stress-test survival probability.
        </p>
        <button
          onClick={() => navigate('/app/businesses/new')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#D4AF37] text-[#0B0D10] text-sm font-semibold hover:bg-[#E5C158] transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Create Business Profile</span>
        </button>
      </div>
    );
  }

  return (
    <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-10 text-center max-w-2xl mx-auto my-8">
      <h2 className="font-display text-xl font-semibold text-white mb-2">{title}</h2>
      <p className="text-sm text-[#9CA3AF] mb-6 leading-relaxed">{description}</p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          onClick={() => navigate('/app/inputs')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1A1F28] border border-white/[0.1] text-white text-sm font-medium hover:bg-[#222834] transition-colors cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>Review Business Inputs</span>
        </button>
        <button
          disabled={simulating}
          onClick={() => runSimulation()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#D4AF37] text-[#0B0D10] text-sm font-semibold hover:bg-[#E5C158] transition-colors disabled:opacity-50 cursor-pointer"
        >
          <Play className="w-4 h-4" />
          <span>{simulating ? 'Running Simulation...' : 'Run Baseline Simulation'}</span>
        </button>
      </div>
    </div>
  );
}
