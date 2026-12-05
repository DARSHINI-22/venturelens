import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { login, register, enterDemo, authLoading } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (mode === 'register') {
        await register(name, email, password);
        navigate('/app/businesses/new');
      } else {
        await login(email, password);
        navigate('/app');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    }
  };

  const handleDemo = async () => {
    setError(null);
    try {
      await enterDemo();
      navigate('/app');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start demo session.');
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0D10] text-[#F4F5F7] flex flex-col">
      <header className="border-b border-white/[0.08] px-6 h-16 flex items-center justify-between">
        <Link to="/" className="font-display text-lg font-bold tracking-tight text-white">
          Venture<span className="text-[#D4AF37]">Lens</span>
        </Link>
        <Link to="/" className="text-sm text-[#9CA3AF] hover:text-white transition-colors">
          Back to Home
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-[#12151B] border border-white/[0.08] rounded-2xl p-8">
          <div className="mb-6">
            <h1 className="font-display text-2xl font-semibold text-white">
              {mode === 'login' ? 'Sign In to VentureLens' : 'Create Your Account'}
            </h1>
            <p className="text-sm text-[#9CA3AF] mt-1">
              {mode === 'login'
                ? 'Access your saved business models, simulations, and risk reports.'
                : 'Validate unit economics, cash runway, and survival odds before investing.'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 bg-[#0B0D10] rounded-lg border border-white/[0.06] mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#1C212B] text-white'
                  : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-[#1C212B] text-white'
                  : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="mb-5 p-3 rounded-lg bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs text-[#FCA5A5]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Mercer"
                    className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg pl-9 pr-3 py-2.5 text-sm text-white placeholder-[#6B7280] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="founder@company.com"
                  className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg pl-9 pr-3 py-2.5 text-sm text-white placeholder-[#6B7280] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full bg-[#0B0D10] border border-white/[0.1] rounded-lg pl-9 pr-10 py-2.5 text-sm text-white placeholder-[#6B7280] focus:outline-none focus:border-[#D4AF37]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-white cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#D4AF37] text-[#0B0D10] text-sm font-semibold hover:bg-[#E5C158] transition-colors disabled:opacity-50 cursor-pointer"
            >
              <span>
                {authLoading
                  ? 'Processing...'
                  : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="my-6 flex items-center gap-3 text-xs text-[#6B7280]">
            <div className="flex-1 h-px bg-white/[0.08]" />
            <span>or</span>
            <div className="flex-1 h-px bg-white/[0.08]" />
          </div>

          <button
            type="button"
            disabled={authLoading}
            onClick={handleDemo}
            className="w-full py-2.5 px-4 rounded-lg bg-[#181C24] border border-white/[0.1] text-white text-sm font-medium hover:bg-[#202631] transition-colors cursor-pointer disabled:opacity-50"
          >
            Enter Pre-Populated Demo Session
          </button>
        </div>
      </main>
    </div>
  );
}
