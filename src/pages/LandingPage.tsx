import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BarChart2, CheckCircle2, Compass, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../lib/format';

export default function LandingPage() {
  const navigate = useNavigate();
  const { enterDemo, authLoading } = useAuth();

  // Interactive product preview state on landing page (live arithmetic preview)
  const [price, setPrice] = useState(38);
  const [varCost, setVarCost] = useState(19);
  const [fixedCost, setFixedCost] = useState(14500);
  const [dailyOrders, setDailyOrders] = useState(36);
  const [capital, setCapital] = useState(75000);

  const preview = useMemo(() => {
    const cm = price - varCost;
    const monthlyRev = price * dailyOrders * 26;
    const monthlyProfit = cm * dailyOrders * 26 - fixedCost;
    const breakEvenOrders = cm > 0 ? fixedCost / (cm * 26) : null;
    const runway =
      monthlyProfit >= 0
        ? null
        : monthlyProfit < 0
        ? capital / Math.abs(monthlyProfit)
        : 0;
    return { cm, monthlyRev, monthlyProfit, breakEvenOrders, runway };
  }, [price, varCost, fixedCost, dailyOrders, capital]);

  const handleDemo = async () => {
    await enterDemo();
    navigate('/app');
  };

  return (
    <div className="min-h-screen bg-[#0B0D10] text-[#F4F5F7]">
      {/* 3-Zone Top Bar Contract */}
      <header className="border-b border-white/[0.08] bg-[#0B0D10]/95 backdrop-blur sticky top-0 z-40">
        <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Venture<span className="text-[#D4AF37]">Lens</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#9CA3AF]">
            <a
              href="#capabilities"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#how-it-works"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#survival-intelligence"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Survival Engine
            </a>
            <Link
              to="/auth"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </Link>
          </nav>

          <div className="shrink-0">
            <Link
              to="/auth?mode=register"
              className="inline-flex items-center px-4 py-2 rounded-lg bg-[#D4AF37] text-[#0B0D10] text-sm font-semibold hover:bg-[#E5C158] transition-colors whitespace-nowrap shrink-0"
            >
              Start Validating Your Business
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-[1280px] mx-auto px-6 pt-16 pb-20 lg:pt-24 lg:pb-28">
        <div className="grid lg:grid-cols-12 gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium text-[#D4AF37] tracking-wide mb-4">
              VentureLens Decision Laboratory · Test Before You Invest
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-semibold tracking-tight text-white leading-[1.08] [text-wrap:balance] mb-6">
              Know Whether Your Business Can Survive Before You Invest.
            </h1>
            <p className="text-base sm:text-lg text-[#9CA3AF] leading-relaxed max-w-xl mb-8">
              VentureLens transforms your startup assumptions into financial simulations, survival insights and actionable business decisions.
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <Link
                to="/auth?mode=register"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#D4AF37] text-[#0B0D10] text-sm font-semibold hover:bg-[#E5C158] transition-colors whitespace-nowrap"
              >
                <span>Start Validating Your Business</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                onClick={handleDemo}
                disabled={authLoading}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#141820] border border-white/[0.12] text-white text-sm font-medium hover:bg-[#1C212C] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                <span>{authLoading ? 'Opening Workspace...' : 'Explore Live Workspace'}</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-6 mt-12 pt-8 border-t border-white/[0.08]">
              <div>
                <div className="font-mono text-2xl font-semibold text-white tabular-nums">
                  20,000
                </div>
                <div className="text-xs text-[#9CA3AF] mt-1">Correlated trials per run</div>
              </div>
              <div>
                <div className="font-mono text-2xl font-semibold text-[#D4AF37] tabular-nums">
                  7 Thresholds
                </div>
                <div className="text-xs text-[#9CA3AF] mt-1">Exact failure-point discovery</div>
              </div>
              <div>
                <div className="font-mono text-2xl font-semibold text-[#10B981] tabular-nums">
                  3 Scenarios
                </div>
                <div className="text-xs text-[#9CA3AF] mt-1">Optimistic to Pessimistic</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-white/[0.1] bg-[#12151B] min-h-[340px]">
            <img
              src="/src/assets/images/hero_venture_laboratory_1796421681856.jpg"
              alt="VentureLens architectural financial decision workspace"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover lg:absolute lg:inset-0"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D10]/90 via-[#0B0D10]/25 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs text-[#D4AF37] font-medium">Quantitative Capital Protection</p>
                <p className="text-sm text-white/90 mt-0.5 max-w-md">
                  Separates operating break-even from cash depletion risk and initial capital recovery.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Product Preview */}
      <section className="border-y border-white/[0.08] bg-[#101318]">
        <div className="max-w-[1280px] mx-auto px-6 py-20">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs font-medium text-[#D4AF37] mb-2">Interactive Model Preview</p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
                Test Unit Economics Sensitivity in Real Time
              </h2>
            </div>
            <p className="text-sm text-[#9CA3AF] max-w-md">
              Adjust price, unit cost, fixed overhead, and daily demand below to preview monthly operating profit and break-even thresholds.
            </p>
          </div>

          <div className="grid lg:grid-cols-12 gap-8 bg-[#141820] border border-white/[0.08] rounded-2xl p-6 sm:p-8">
            <div className="lg:col-span-6 space-y-5">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-[#D1D5DB]">Selling Price per Unit</span>
                  <span className="font-mono text-white tabular-nums">{formatCurrency(price)}</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={120}
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                  className="w-full accent-[#D4AF37] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-[#D1D5DB]">Variable Cost per Unit</span>
                  <span className="font-mono text-white tabular-nums">{formatCurrency(varCost)}</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={80}
                  value={varCost}
                  onChange={(e) => setVarCost(Number(e.target.value))}
                  className="w-full accent-[#D4AF37] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-[#D1D5DB]">Expected Daily Orders</span>
                  <span className="font-mono text-white tabular-nums">{dailyOrders} orders/day</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={120}
                  value={dailyOrders}
                  onChange={(e) => setDailyOrders(Number(e.target.value))}
                  className="w-full accent-[#D4AF37] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-[#D1D5DB]">Monthly Fixed Expenses</span>
                  <span className="font-mono text-white tabular-nums">{formatCurrency(fixedCost)}</span>
                </div>
                <input
                  type="range"
                  min={2000}
                  max={40000}
                  step={500}
                  value={fixedCost}
                  onChange={(e) => setFixedCost(Number(e.target.value))}
                  className="w-full accent-[#D4AF37] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-[#D1D5DB]">Available Launch Capital</span>
                  <span className="font-mono text-white tabular-nums">{formatCurrency(capital)}</span>
                </div>
                <input
                  type="range"
                  min={10000}
                  max={250000}
                  step={5000}
                  value={capital}
                  onChange={(e) => setCapital(Number(e.target.value))}
                  className="w-full accent-[#D4AF37] cursor-pointer"
                />
              </div>
            </div>

            <div className="lg:col-span-6 grid sm:grid-cols-2 gap-4 content-center">
              <div className="p-5 rounded-xl bg-[#0E1116] border border-white/[0.06]">
                <div className="text-xs text-[#9CA3AF] mb-1">Estimated Monthly Revenue</div>
                <div className="font-mono text-2xl font-semibold text-white tabular-nums">
                  {formatCurrency(preview.monthlyRev)}
                </div>
                <div className="text-xs text-[#6B7280] mt-1">26 operating days / month</div>
              </div>

              <div className="p-5 rounded-xl bg-[#0E1116] border border-white/[0.06]">
                <div className="text-xs text-[#9CA3AF] mb-1">Monthly Operating Profit</div>
                <div
                  className={`font-mono text-2xl font-semibold tabular-nums ${
                    preview.monthlyProfit >= 0 ? 'text-[#10B981]' : 'text-[#EF4444]'
                  }`}
                >
                  {formatCurrency(preview.monthlyProfit)}
                </div>
                <div className="text-xs text-[#6B7280] mt-1">
                  Unit margin: {formatCurrency(preview.cm)}/unit
                </div>
              </div>

              <div className="p-5 rounded-xl bg-[#0E1116] border border-white/[0.06]">
                <div className="text-xs text-[#9CA3AF] mb-1">Break-Even Daily Demand</div>
                <div className="font-mono text-2xl font-semibold text-[#D4AF37] tabular-nums">
                  {preview.breakEvenOrders !== null
                    ? `${preview.breakEvenOrders.toFixed(1)} / day`
                    : 'Unviable'}
                </div>
                <div className="text-xs text-[#6B7280] mt-1">
                  {preview.breakEvenOrders === null
                    ? 'Price must exceed variable cost'
                    : dailyOrders >= preview.breakEvenOrders
                    ? 'Above operating break-even'
                    : `${(preview.breakEvenOrders - dailyOrders).toFixed(1)} orders short`}
                </div>
              </div>

              <div className="p-5 rounded-xl bg-[#0E1116] border border-white/[0.06]">
                <div className="text-xs text-[#9CA3AF] mb-1">Estimated Cash Runway</div>
                <div
                  className={`font-mono text-2xl font-semibold tabular-nums ${
                    preview.runway === null
                      ? 'text-[#10B981]'
                      : preview.runway < 6
                      ? 'text-[#EF4444]'
                      : 'text-[#F59E0B]'
                  }`}
                >
                  {preview.runway === null
                    ? 'Cash-Flow Positive'
                    : `${preview.runway.toFixed(1)} months`}
                </div>
                <div className="text-xs text-[#6B7280] mt-1">
                  Full Monte Carlo adds stochastic volatility
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Key Capabilities Bento */}
      <section id="capabilities" className="max-w-[1280px] mx-auto px-6 py-20">
        <div className="mb-12">
          <p className="text-xs font-medium text-[#D4AF37] mb-2">Platform Architecture</p>
          <h2 className="font-display text-3xl font-semibold text-white [text-wrap:balance] max-w-2xl">
            Built to Answer the Hardest Questions Before You Commit Capital
          </h2>
        </div>

        <div className="grid md:grid-cols-6 gap-6">
          <div className="md:col-span-4 bg-[#12151B] border border-white/[0.08] rounded-xl p-7">
            <div className="text-xs font-mono text-[#D4AF37] mb-3">01. Correlated Monte Carlo Engine</div>
            <h3 className="font-display text-xl font-semibold text-white mb-2">
              Separate Operating Loss Risk from Cash Depletion Risk
            </h3>
            <p className="text-sm text-[#9CA3AF] leading-relaxed">
              Run 1,000 to 20,000 reproducible trials modeling correlated demand shocks, marketing variance, cost inflation, price elasticity, and supplier disruptions. Inspect P10–P90 ending cash fan charts and exact depletion probabilities.
            </p>
          </div>

          <div className="md:col-span-2 bg-[#12151B] border border-white/[0.08] rounded-xl p-7">
            <div className="text-xs font-mono text-[#D4AF37] mb-3">02. Failure Point Finder</div>
            <h3 className="font-display text-xl font-semibold text-white mb-2">
              Exact Breaking Thresholds
            </h3>
            <p className="text-sm text-[#9CA3AF] leading-relaxed">
              Pinpoint the minimum daily orders, minimum selling price, maximum variable cost, and minimum launch capital required to avoid insolvency.
            </p>
          </div>

          <div className="md:col-span-2 bg-[#12151B] border border-white/[0.08] rounded-xl p-7">
            <div className="text-xs font-mono text-[#D4AF37] mb-3">03. Operational Bottlenecks</div>
            <h3 className="font-display text-xl font-semibold text-white mb-2">
              Capacity & Lead-Time Audits
            </h3>
            <p className="text-sm text-[#9CA3AF] leading-relaxed">
              Detect when production limits, delivery ceilings, staffing throughput, or supplier lead times silently cap your revenue potential.
            </p>
          </div>

          <div className="md:col-span-2 bg-[#12151B] border border-white/[0.08] rounded-xl p-7">
            <div className="text-xs font-mono text-[#D4AF37] mb-3">04. Decision Optimizer</div>
            <h3 className="font-display text-xl font-semibold text-white mb-2">
              Rank Strategic Levers
            </h3>
            <p className="text-sm text-[#9CA3AF] leading-relaxed">
              Test pricing shifts, supplier cost cuts, rent renegotiations, and capital buffers against your baseline using identical seeds.
            </p>
          </div>

          <div className="md:col-span-2 bg-[#12151B] border border-white/[0.08] rounded-xl p-7">
            <div className="text-xs font-mono text-[#D4AF37] mb-3">05. Grounded AI Advisor</div>
            <h3 className="font-display text-xl font-semibold text-white mb-2">
              Analysis Anchored in Math
            </h3>
            <p className="text-sm text-[#9CA3AF] leading-relaxed">
              Receive structured executive assessments and interactive Q&A grounded strictly in your computed simulation outputs.
            </p>
          </div>
        </div>
      </section>

      {/* How It Works & Survival Intelligence */}
      <section id="how-it-works" className="border-t border-white/[0.08] bg-[#101318]">
        <div className="max-w-[1280px] mx-auto px-6 py-20 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-white/[0.1] bg-[#141820]">
            <img
              src="/src/assets/images/founder_strategy_review_1796421682210.jpg"
              alt="Founders reviewing financial stress test ledger"
              referrerPolicy="no-referrer"
              className="w-full h-auto object-cover"
            />
          </div>

          <div id="survival-intelligence" className="lg:col-span-7 space-y-6">
            <p className="text-xs font-medium text-[#D4AF37]">Business Survival Intelligence</p>
            <h2 className="font-display text-3xl font-semibold text-white [text-wrap:balance]">
              From Raw Assumptions to Auditable Survival Classification
            </h2>
            <p className="text-sm sm:text-base text-[#9CA3AF] leading-relaxed">
              Every input carries a confidence classification—Verified, User Estimated, or System Assumed—so you know which unverified numbers drive the greatest financial risk.
            </p>

            <div className="grid sm:grid-cols-2 gap-5 pt-2">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#10B981] shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-semibold text-white">Rule-Based Health Rating</h4>
                  <p className="text-xs text-[#9CA3AF] mt-1">
                    Classifications from Strong Survival Outlook to Critical Risk are derived from quantitative survival and adequacy rules.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <BarChart2 className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-semibold text-white">Optimistic to Pessimistic</h4>
                  <p className="text-xs text-[#9CA3AF] mt-1">
                    Compare baseline assumptions against upside and downturn scenarios side by side, or create custom stress tests.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Compass className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-semibold text-white">Break-Even vs. Payback</h4>
                  <p className="text-xs text-[#9CA3AF] mt-1">
                    Track monthly operating break-even separately from full recovery of your initial launch capital.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#10B981] shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-semibold text-white">Exportable PDF Dossiers</h4>
                  <p className="text-xs text-[#9CA3AF] mt-1">
                    Save, compare, and export complete simulation reports with assumptions, charts, and recommendations.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-4">
              <Link
                to="/auth?mode=register"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#D4AF37] text-[#0B0D10] text-sm font-semibold hover:bg-[#E5C158] transition-colors"
              >
                <span>Start Validating Your Business</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-white/[0.08] bg-[#0B0D10] py-10">
        <div className="max-w-[1280px] mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#6B7280]">
          <div>
            <span className="font-display font-semibold text-white">VentureLens</span>
            <span className="mx-2">·</span>
            <span>Test Before You Invest.</span>
          </div>
          <div className="flex items-center gap-6">
            <Link to="/auth" className="hover:text-[#D1D5DB]">
              Sign In
            </Link>
            <Link to="/auth?mode=register" className="hover:text-[#D1D5DB]">
              Create Account
            </Link>
            <button onClick={handleDemo} className="hover:text-[#D1D5DB] cursor-pointer">
              Demo Workspace
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
