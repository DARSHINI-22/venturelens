import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2 } from 'lucide-react';
import EmptySimulationState from '../components/EmptySimulationState';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../lib/format';

export default function OperationalRisksPage() {
  const { selectedBusiness, latestSimulation } = useAuth();

  if (!selectedBusiness || !latestSimulation) {
    return <EmptySimulationState />;
  }

  const { bottlenecks, inputs } = latestSimulation;

  const capacityBars = [
    {
      name: 'Expected Demand',
      Capacity: inputs.expectedDailyOrders,
    },
    {
      name: 'Production Cap',
      Capacity: inputs.dailyProductionCapacity,
    },
    {
      name: 'Delivery Cap',
      Capacity: inputs.maxDeliveryCapacity,
    },
    {
      name: 'Staff Throughput',
      Capacity: inputs.availableEmployees * inputs.ordersPerEmployeePerDay,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-white">
          Operational Bottleneck & Risk Analysis
        </h1>
        <p className="text-sm text-[#9CA3AF] mt-1">
          Evaluates production ceilings, delivery bandwidth, staff throughput, and inventory lead-time resilience.
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="text-xs text-[#9CA3AF]">Effective Daily Throughput Cap</div>
          <div className="font-mono text-2xl font-semibold text-white tabular-nums mt-1">
            {bottlenecks.effectiveDailyCap} orders/day
          </div>
          <div className="text-xs text-[#6B7280] mt-1">
            Expected demand: {inputs.expectedDailyOrders}/day
          </div>
        </div>

        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="text-xs text-[#9CA3AF]">Unmet Daily Orders</div>
          <div
            className={`font-mono text-2xl font-semibold tabular-nums mt-1 ${
              bottlenecks.unmetDailyOrders > 0 ? 'text-[#EF4444]' : 'text-[#10B981]'
            }`}
          >
            {bottlenecks.unmetDailyOrders} / day
          </div>
          <div className="text-xs text-[#6B7280] mt-1">
            Utilization: {bottlenecks.capacityUtilizationPct}%
          </div>
        </div>

        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="text-xs text-[#9CA3AF]">Monthly Lost Revenue</div>
          <div
            className={`font-mono text-2xl font-semibold tabular-nums mt-1 ${
              bottlenecks.monthlyLostRevenue > 0 ? 'text-[#EF4444]' : 'text-[#10B981]'
            }`}
          >
            {formatCurrency(bottlenecks.monthlyLostRevenue)}
          </div>
          <div className="text-xs text-[#6B7280] mt-1">Direct cap constraint loss</div>
        </div>

        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5">
          <div className="text-xs text-[#9CA3AF]">Inventory Cover vs. Lead Time</div>
          <div className="font-mono text-2xl font-semibold text-[#D4AF37] tabular-nums mt-1">
            {inputs.expectedDailyOrders > 0
              ? `${(inputs.inventoryUnitsAvailable / inputs.expectedDailyOrders).toFixed(1)} days`
              : '—'}
          </div>
          <div className="text-xs text-[#6B7280] mt-1">
            Supplier lead time: {inputs.supplierLeadTimeDays} days
          </div>
        </div>
      </div>

      {/* Capacity Chart */}
      <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-6">
        <h2 className="text-sm font-semibold text-white mb-1">Daily Operational Capacity Profile</h2>
        <p className="text-xs text-[#9CA3AF] mb-4">
          Comparing baseline daily demand against each operational constraint
        </p>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={capacityBars}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1F2430" />
              <XAxis dataKey="name" stroke="#6B7280" tick={{ fontSize: 11 }} />
              <YAxis stroke="#6B7280" tick={{ fontSize: 11 }} />
              <Tooltip
                contentStyle={{ backgroundColor: '#141820', borderColor: '#2A303E', fontSize: 12 }}
                formatter={(v) => `${Number(v ?? 0)} units/day`}
              />
              <Bar dataKey="Capacity" fill="#D4AF37" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottleneck List */}
      <div className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-white">
          Detected Bottlenecks ({bottlenecks.bottlenecks.length})
        </h2>

        {bottlenecks.bottlenecks.length === 0 ? (
          <div className="bg-[#12151B] border border-[#10B981]/30 rounded-xl p-6 flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#10B981] shrink-0" />
            <p className="text-sm text-[#D1D5DB]">
              No active operational bottlenecks detected. Production, delivery, staffing, and inventory buffers satisfy current demand assumptions.
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {bottlenecks.bottlenecks.map((b) => (
              <div
                key={b.id}
                className="bg-[#12151B] border border-white/[0.08] rounded-xl p-6 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-[#9CA3AF]">{b.affectedCapacity}</div>
                    <h3 className="font-display text-base font-semibold text-white mt-0.5">
                      {b.type}
                    </h3>
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      b.severity === 'critical'
                        ? 'text-[#EF4444]'
                        : b.severity === 'high'
                        ? 'text-[#F59E0B]'
                        : 'text-[#D4AF37]'
                    }`}
                  >
                    {b.severity.toUpperCase()}
                  </span>
                </div>

                <p className="text-xs text-[#D1D5DB] leading-relaxed">{b.description}</p>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/[0.06] text-xs">
                  <div>
                    <div className="text-[#6B7280]">Current Limit</div>
                    <div className="font-mono text-white tabular-nums">{b.currentLimit}</div>
                  </div>
                  <div>
                    <div className="text-[#6B7280]">Required</div>
                    <div className="font-mono text-white tabular-nums">{b.requiredCapacity}</div>
                  </div>
                  <div>
                    <div className="text-[#6B7280]">Est. Impact</div>
                    <div className="font-mono text-[#EF4444] tabular-nums">
                      {formatCurrency(b.estimatedMonthlyFinancialImpact)}/mo
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-white/[0.06]">
                  <div className="text-xs font-medium text-[#D4AF37] mb-1.5">Corrective Actions</div>
                  <ul className="space-y-1 text-xs text-[#9CA3AF]">
                    {b.correctiveActions.map((act, idx) => (
                      <li key={idx}>• {act}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
