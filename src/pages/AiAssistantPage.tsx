import { useEffect, useState } from 'react';
import { Bot, Send, Sparkles, Trash2 } from 'lucide-react';
import EmptySimulationState from '../components/EmptySimulationState';
import { useAuth } from '../context/AuthContext';
import { aiApi, extractErrorMessage } from '../lib/api';
import { formatDateTime } from '../lib/format';
import type { AiChatMessage, AiRecommendationItem, AiStructuredAnalysis } from '../types';

const QUICK_QUESTIONS = [
  'What is the biggest risk in my business?',
  'How can I improve my survival probability?',
  'What if my daily demand drops by 30%?',
  'Should I increase my selling price?',
  'How much additional capital might I need?',
  'Which expense should I reduce first?',
];

function RecommendationSection({
  title,
  items,
}: {
  title: string;
  items: AiRecommendationItem[];
}) {
  if (!items || items.length === 0) return null;
  return (
    <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-5 space-y-3">
      <h3 className="text-sm font-semibold text-[#D4AF37]">{title}</h3>
      <div className="space-y-3">
        {items.map((item, idx) => (
          <div key={idx} className="p-4 rounded-lg bg-[#0E1116] border border-white/[0.06] space-y-1.5 text-xs">
            <div className="font-semibold text-white">{item.recommendedAction}</div>
            <div className="text-[#9CA3AF]">
              <span className="text-[#D1D5DB] font-medium">Problem:</span> {item.problemIdentified}
            </div>
            <div className="text-[#9CA3AF]">
              <span className="text-[#D1D5DB] font-medium">Rationale:</span> {item.reason}
            </div>
            <div className="text-[#10B981]">
              <span className="font-medium">Expected Impact:</span> {item.expectedMeasurableImpact}
            </div>
            <div className="text-[#6B7280] italic">
              Limitation: {item.confidenceOrLimitation}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AiAssistantPage() {
  const { selectedBusiness, latestSimulation } = useAuth();
  const [analysis, setAnalysis] = useState<AiStructuredAnalysis | null>(null);
  const [chats, setChats] = useState<AiChatMessage[]>([]);
  const [question, setQuestion] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedBusiness) return;
    setError(null);
    aiApi
      .getHistory(selectedBusiness.id)
      .then((res) => {
        setAnalysis(res.analysis);
        setChats(res.chats);
      })
      .catch((err) => setError(extractErrorMessage(err)));
  }, [selectedBusiness?.id]);

  if (!selectedBusiness || !latestSimulation) {
    return <EmptySimulationState />;
  }

  const handleGenerateAudit = async () => {
    setAnalyzing(true);
    setError(null);
    try {
      const res = await aiApi.analyze(selectedBusiness.id, latestSimulation.id);
      setAnalysis(res.analysis);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSendQuestion = async (qText?: string) => {
    const q = (qText ?? question).trim();
    if (!q) return;
    setSending(true);
    setError(null);
    if (!qText) setQuestion('');
    try {
      const res = await aiApi.chat(selectedBusiness.id, q);
      setChats((prev) => [...prev, res.userMessage, res.assistantMessage]);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const handleClearChat = async () => {
    await aiApi.clearChat(selectedBusiness.id);
    setChats([]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-white">
            AI Business Decision Assistant
          </h1>
          <p className="text-sm text-[#9CA3AF] mt-1">
            Grounded strictly in your computed financials, Monte Carlo distributions, failure points, and operational bottlenecks.
          </p>
        </div>

        <button
          onClick={handleGenerateAudit}
          disabled={analyzing}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#D4AF37] text-[#0B0D10] text-sm font-semibold hover:bg-[#E5C158] transition-colors disabled:opacity-50 cursor-pointer shrink-0"
        >
          <Sparkles className="w-4 h-4" />
          <span>{analyzing ? 'Generating Executive Audit...' : analysis ? 'Refresh AI Executive Audit' : 'Generate AI Executive Audit'}</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs text-[#FCA5A5]">
          {error}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Structured 10-Part Executive Audit */}
        <div className="lg:col-span-7 space-y-5">
          {!analysis ? (
            <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-8 text-center">
              <Bot className="w-8 h-8 text-[#D4AF37] mx-auto mb-3" />
              <h2 className="font-display text-lg font-semibold text-white mb-2">
                Generate Your Grounded Decision Audit
              </h2>
              <p className="text-xs text-[#9CA3AF] max-w-md mx-auto mb-5 leading-relaxed">
                Click &ldquo;Generate AI Executive Audit&rdquo; to produce a 10-part structured financial, pricing, cost, capital, and operational review built from {latestSimulation.iterations.toLocaleString()} simulated trials.
              </p>
              <button
                onClick={handleGenerateAudit}
                disabled={analyzing}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#D4AF37] text-[#0B0D10] text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{analyzing ? 'Analyzing Simulation...' : 'Generate Executive Audit'}</span>
              </button>
            </div>
          ) : (
            <>
              <div className="bg-[#12151B] border border-white/[0.08] rounded-xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-base font-semibold text-white">
                    1. Executive Business Assessment
                  </h2>
                  <span className="text-[11px] text-[#6B7280]">
                    Generated {formatDateTime(analysis.generatedAt)}
                  </span>
                </div>
                <p className="text-sm text-[#D1D5DB] leading-relaxed">
                  {analysis.executiveAssessment}
                </p>

                <div className="grid sm:grid-cols-2 gap-4 pt-3 border-t border-white/[0.06]">
                  <div>
                    <h3 className="text-xs font-semibold text-[#EF4444] mb-2">Main Financial Risks</h3>
                    <ul className="space-y-1.5 text-xs text-[#D1D5DB]">
                      {analysis.mainFinancialRisks.map((r, i) => (
                        <li key={i}>• {r}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-[#F59E0B] mb-2">Failure Pathways</h3>
                    <ul className="space-y-1.5 text-xs text-[#D1D5DB]">
                      {analysis.reasonsBusinessMayFail.map((r, i) => (
                        <li key={i}>• {r}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-3 border-t border-white/[0.06]">
                  <h3 className="text-xs font-semibold text-[#D4AF37] mb-2">
                    Assumptions Requiring Immediate Field Verification
                  </h3>
                  <ul className="space-y-1 text-xs text-[#9CA3AF]">
                    {analysis.assumptionsRequiringVerification.map((a, i) => (
                      <li key={i}>• {a}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <RecommendationSection title="Prioritized Next Actions" items={analysis.prioritizedNextActions} />
              <RecommendationSection title="Cost-Reduction Recommendations" items={analysis.costReductionRecommendations} />
              <RecommendationSection title="Pricing Recommendations" items={analysis.pricingRecommendations} />
              <RecommendationSection title="Demand Improvement Strategies" items={analysis.demandImprovementStrategies} />
              <RecommendationSection title="Capital Management Recommendations" items={analysis.capitalManagementRecommendations} />
              <RecommendationSection title="Operational Improvement Strategies" items={analysis.operationalImprovementStrategies} />
            </>
          )}
        </div>

        {/* Interactive Grounded Q&A Panel */}
        <div className="lg:col-span-5">
          <div className="bg-[#12151B] border border-white/[0.08] rounded-xl flex flex-col h-[700px] sticky top-20">
            <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-white">Interactive Decision Q&amp;A</h2>
                <p className="text-[11px] text-[#9CA3AF]">
                  Ask scenario or sensitivity questions about {selectedBusiness.name}
                </p>
              </div>
              {chats.length > 0 && (
                <button
                  onClick={handleClearChat}
                  className="p-1.5 rounded-lg text-[#6B7280] hover:text-white cursor-pointer"
                  title="Clear chat history"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="px-4 py-3 border-b border-white/[0.06] flex flex-wrap gap-1.5">
              {QUICK_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={sending}
                  onClick={() => handleSendQuestion(q)}
                  className="text-[11px] px-2.5 py-1 rounded-md bg-[#181C24] border border-white/[0.08] text-[#D1D5DB] hover:border-[#D4AF37]/50 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {chats.length === 0 ? (
                <div className="text-xs text-[#6B7280] text-center mt-12 px-4 leading-relaxed">
                  Select a prompt above or type a question below. Answers separate computed simulation facts from strategic suggestions.
                </div>
              ) : (
                chats.map((msg) => (
                  <div
                    key={msg.id}
                    className={`p-3.5 rounded-xl text-xs leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-[#D4AF37]/15 border border-[#D4AF37]/30 text-white ml-8'
                        : 'bg-[#0E1116] border border-white/[0.06] text-[#D1D5DB] mr-6'
                    }`}
                  >
                    <div className="text-[10px] font-medium text-[#9CA3AF] mb-1">
                      {msg.role === 'user' ? 'You' : 'VentureLens Advisor'}
                    </div>
                    {msg.content}
                  </div>
                ))
              )}
              {sending && (
                <div className="p-3.5 rounded-xl bg-[#0E1116] border border-white/[0.06] text-xs text-[#9CA3AF] mr-6">
                  Evaluating simulation data and formulating response...
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendQuestion();
              }}
              className="p-3 border-t border-white/[0.08] flex items-center gap-2"
            >
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask about price, demand drop, runway, or expenses..."
                className="flex-1 bg-[#0B0D10] border border-white/[0.1] rounded-lg px-3 py-2 text-xs text-white placeholder-[#6B7280] focus:outline-none focus:border-[#D4AF37]"
              />
              <button
                type="submit"
                disabled={sending || !question.trim()}
                className="p-2 rounded-lg bg-[#D4AF37] text-[#0B0D10] hover:bg-[#E5C158] disabled:opacity-50 cursor-pointer"
                aria-label="Send question"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
