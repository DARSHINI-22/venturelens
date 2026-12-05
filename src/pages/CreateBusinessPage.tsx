import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { businessApi, extractErrorMessage } from '../lib/api';

const CATEGORIES = [
  'Food & Beverage',
  'E-Commerce & Retail',
  'SaaS & Software',
  'Logistics & Delivery',
  'Healthcare & Wellness',
  'Manufacturing & Hardware',
  'Professional Services',
  'Hospitality & Travel',
];

const MODELS = [
  'Direct-to-Consumer',
  'Subscription / Recurring',
  'B2B Per-Order Contract',
  'Retail Storefront',
  'Marketplace / Commission',
  'Hybrid Online & Physical',
];

const STAGES = [
  'Idea Concept',
  'Pre-Launch Validation',
  'Early Pilot',
  'Revenue Generating',
  'Expansion / Scaling',
];

export default function CreateBusinessPage() {
  const { refreshWorkspace } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [businessModel, setBusinessModel] = useState(MODELS[0]);
  const [stage, setStage] = useState(STAGES[1]);
  const [location, setLocation] = useState('Austin, TX');
  const [targetSegment, setTargetSegment] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const created = await businessApi.create({
        name,
        category,
        description,
        location,
        businessModel,
        stage,
        targetSegment,
      });
      await refreshWorkspace(created.id);
      navigate('/app/inputs');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-white">
          Create Business Profile
        </h1>
        <p className="text-sm text-[#9CA3AF] mt-1">
          Define your venture’s operating context before entering financial and operational assumptions.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs text-[#FCA5A5]">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-[#12151B] border border-white/[0.08] rounded-xl p-6 sm:p-8 space-y-5"
      >
        <div className="grid sm:grid-cols-2 gap-5">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
              Business Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., HarborBake Artisan Kitchen"
              className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-[#6B7280] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
              Business Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
              Business Model
            </label>
            <select
              value={businessModel}
              onChange={(e) => setBusinessModel(e.target.value)}
              className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
            >
              {MODELS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
              Business Stage
            </label>
            <select
              value={stage}
              onChange={(e) => setStage(e.target.value)}
              className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
            >
              {STAGES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
              Primary Market Location
            </label>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Seattle, WA"
              className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-[#6B7280] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
              Target Customer Segment
            </label>
            <input
              type="text"
              required
              value={targetSegment}
              onChange={(e) => setTargetSegment(e.target.value)}
              placeholder="e.g., Independent local cafes & remote workers within 5 miles"
              className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-[#6B7280] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
              Business Description
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what you sell, how orders are fulfilled, and key cost drivers..."
              className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-[#6B7280] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/app/businesses')}
            className="px-4 py-2.5 rounded-lg bg-[#1A1F28] text-sm text-[#D1D5DB] hover:text-white cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#D4AF37] text-[#0B0D10] text-sm font-semibold hover:bg-[#E5C158] transition-colors disabled:opacity-50 cursor-pointer"
          >
            <span>{submitting ? 'Creating...' : 'Create & Configure Assumptions'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
