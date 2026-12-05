import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authApi, extractErrorMessage } from '../lib/api';

export default function SettingsPage() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [defaultIterations, setDefaultIterations] = useState(user?.defaultIterations ?? 5000);
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    setError(null);
    try {
      const updated = await authApi.updateSettings({
        name: name.trim(),
        defaultIterations,
        newPassword: newPassword.trim() || undefined,
      });
      setUser(updated);
      setNewPassword('');
      setFeedback('Account preferences updated successfully.');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-white">Account Settings</h1>
        <p className="text-sm text-[#9CA3AF] mt-1">
          Manage your user profile, default Monte Carlo trial depth, and password security.
        </p>
      </div>

      {feedback && (
        <div className="p-3 rounded-lg bg-[#10B981]/10 border border-[#10B981]/30 text-xs text-[#6EE7B7] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}
      {error && (
        <div className="p-3 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs text-[#FCA5A5]">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="bg-[#12151B] border border-white/[0.08] rounded-xl p-6 space-y-5"
      >
        <div>
          <label className="block text-xs font-medium text-[#D1D5DB] mb-1.5">Email Address</label>
          <input
            type="email"
            disabled
            value={user?.email ?? ''}
            className="w-full bg-[#0B0D10]/60 border border-white/[0.06] rounded-lg px-3.5 py-2.5 text-sm text-[#9CA3AF]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#D1D5DB] mb-1.5">Full Name</label>
          <input
            type="text"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
            Default Monte Carlo Iterations for New Businesses
          </label>
          <select
            value={defaultIterations}
            onChange={(e) => setDefaultIterations(Number(e.target.value))}
            className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
          >
            <option value={1000}>1,000 iterations (Fastest)</option>
            <option value={5000}>5,000 iterations (Balanced Default)</option>
            <option value={10000}>10,000 iterations (High Precision)</option>
            <option value={20000}>20,000 iterations (Maximum Precision)</option>
          </select>
        </div>

        {!user?.isDemo && (
          <div>
            <label className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
              Change Password (Leave blank to keep current)
            </label>
            <input
              type="password"
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-[#6B7280] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>
        )}

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-lg bg-[#D4AF37] text-[#0B0D10] text-sm font-semibold hover:bg-[#E5C158] transition-colors cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
