import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Edit3, Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { businessApi, extractErrorMessage } from '../lib/api';
import { formatDateTime } from '../lib/format';
import type { BusinessProfile } from '../types';

export default function BusinessesPage() {
  const { businesses, selectedBusiness, selectBusiness, refreshWorkspace } = useAuth();
  const navigate = useNavigate();

  const [editing, setEditing] = useState<BusinessProfile | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      await businessApi.update(editing.id, {
        name: editing.name,
        category: editing.category,
        description: editing.description,
        location: editing.location,
        businessModel: editing.businessModel,
        stage: editing.stage,
        targetSegment: editing.targetSegment,
      });
      await refreshWorkspace(editing.id);
      setEditing(null);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    setError(null);
    try {
      await businessApi.remove(id);
      await refreshWorkspace();
    } catch (err) {
      setError(`Could not delete ${name}: ${extractErrorMessage(err)}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-white">My Businesses</h1>
          <p className="text-sm text-[#9CA3AF] mt-1">
            Create, isolate, and manage multiple startup profiles and validation assumptions.
          </p>
        </div>
        <button
          onClick={() => navigate('/app/businesses/new')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#D4AF37] text-[#0B0D10] text-sm font-semibold hover:bg-[#E5C158] transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Business Profile</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs text-[#FCA5A5]">
          {error}
        </div>
      )}

      {editing && (
        <form
          onSubmit={handleSaveEdit}
          className="bg-[#12151B] border border-[#D4AF37]/40 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-white">
              Edit Business Profile
            </h2>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-xs text-[#9CA3AF] hover:text-white cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-[#9CA3AF] mb-1">Business Name</label>
              <input
                type="text"
                required
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9CA3AF] mb-1">Category</label>
              <input
                type="text"
                required
                value={editing.category}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9CA3AF] mb-1">Location</label>
              <input
                type="text"
                required
                value={editing.location}
                onChange={(e) => setEditing({ ...editing, location: e.target.value })}
                className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9CA3AF] mb-1">Business Model</label>
              <input
                type="text"
                required
                value={editing.businessModel}
                onChange={(e) => setEditing({ ...editing, businessModel: e.target.value })}
                className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9CA3AF] mb-1">Business Stage</label>
              <input
                type="text"
                required
                value={editing.stage}
                onChange={(e) => setEditing({ ...editing, stage: e.target.value })}
                className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9CA3AF] mb-1">Target Customer Segment</label>
              <input
                type="text"
                required
                value={editing.targetSegment}
                onChange={(e) => setEditing({ ...editing, targetSegment: e.target.value })}
                className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#9CA3AF] mb-1">Description</label>
            <textarea
              rows={2}
              value={editing.description}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-[#D4AF37] text-[#0B0D10] text-sm font-semibold hover:bg-[#E5C158] transition-colors cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      )}

      {businesses.length === 0 ? (
        <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-10 text-center">
          <p className="text-sm text-[#9CA3AF] mb-4">
            You have not created any business profiles yet.
          </p>
          <button
            onClick={() => navigate('/app/businesses/new')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#D4AF37] text-[#0B0D10] text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Your First Business</span>
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {businesses.map((biz) => {
            const isSelected = selectedBusiness?.id === biz.id;
            return (
              <div
                key={biz.id}
                className={`bg-[#12151B] border rounded-xl p-6 flex flex-col justify-between transition-colors ${
                  isSelected ? 'border-[#D4AF37]/50' : 'border-white/[0.08]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-4 mb-2">
                    <div>
                      <h3 className="font-display text-lg font-semibold text-white">
                        {biz.name}
                      </h3>
                      <p className="text-xs text-[#9CA3AF] mt-0.5">
                        {biz.category} · {biz.businessModel} · {biz.location}
                      </p>
                    </div>
                    {isSelected && (
                      <span className="text-xs font-medium text-[#D4AF37] flex items-center gap-1 shrink-0">
                        <Check className="w-3.5 h-3.5" />
                        Active
                      </span>
                    )}
                  </div>

                  <p className="text-sm text-[#D1D5DB] leading-relaxed my-3">
                    {biz.description}
                  </p>

                  <div className="text-xs text-[#9CA3AF] space-y-1 pt-2 border-t border-white/[0.06]">
                    <div>
                      Stage: <span className="text-white">{biz.stage}</span>
                    </div>
                    <div>
                      Target Segment: <span className="text-white">{biz.targetSegment}</span>
                    </div>
                    <div>
                      Updated: <span className="text-white">{formatDateTime(biz.updatedAt)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 mt-5 pt-4 border-t border-white/[0.06]">
                  <div className="flex items-center gap-2">
                    {!isSelected && (
                      <button
                        onClick={() => selectBusiness(biz.id)}
                        className="px-3 py-1.5 rounded-lg bg-[#D4AF37] text-[#0B0D10] text-xs font-semibold hover:bg-[#E5C158] cursor-pointer"
                      >
                        Select Active
                      </button>
                    )}
                    <button
                      onClick={async () => {
                        if (!isSelected) await selectBusiness(biz.id);
                        navigate('/app/inputs');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1A1F28] border border-white/[0.08] text-xs text-white hover:bg-[#232A36] cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span>Assumptions</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setEditing(biz)}
                      className="p-2 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-white/[0.05] cursor-pointer"
                      aria-label={`Edit ${biz.name}`}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(biz.id, biz.name)}
                      className="p-2 rounded-lg text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#EF4444]/10 cursor-pointer"
                      aria-label={`Delete ${biz.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
