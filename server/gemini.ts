import { GoogleGenAI, Type } from '@google/genai';
import type {
  AiStructuredAnalysis,
  BusinessProfile,
  FullSimulationBundle,
} from './engine/types.ts';

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to enable AI executive analysis.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildGroundedContext(
  business: BusinessProfile,
  sim: FullSimulationBundle
): Record<string, unknown> {
  return {
    businessProfile: {
      name: business.name,
      category: business.category,
      description: business.description,
      location: business.location,
      businessModel: business.businessModel,
      stage: business.stage,
      targetSegment: business.targetSegment,
    },
    assumptions: sim.inputs,
    confidenceSummary: Object.entries(sim.confidence).reduce(
      (acc, [k, v]) => {
        acc[v] = (acc[v] || 0) + 1;
        if (v === 'assumed') acc.assumedFields.push(k);
        return acc;
      },
      { verified: 0, estimated: 0, assumed: 0, assumedFields: [] as string[] }
    ),
    computedFinancials: {
      totalStartingCash: sim.financials.totalStartingCash,
      usableStartingCash: sim.financials.usableStartingCash,
      effectiveDailyDemand: sim.financials.effectiveDailyDemand,
      unconstrainedDailyDemand: sim.financials.unconstrainedDailyDemand,
      capacityLossOrdersPerDay: sim.financials.capacityLossOrdersPerDay,
      monthlyRevenue: sim.financials.monthlyRevenue,
      variableCostPerUnit: sim.financials.variableCostPerUnit,
      monthlyVariableCost: sim.financials.monthlyVariableCost,
      monthlyFixedExpenses: sim.financials.monthlyFixedExpenses,
      monthlyOperatingProfit: sim.financials.monthlyOperatingProfit,
      profitMarginPct: sim.financials.profitMarginPct,
      contributionMarginPerUnit: sim.financials.contributionMarginPerUnit,
      contributionMarginRatio: sim.financials.contributionMarginRatio,
      breakEvenDailyDemand: sim.financials.breakEvenDailyDemand,
      initialInvestmentRecoveryMonths: sim.financials.initialInvestmentRecoveryMonths,
      isCashFlowPositive: sim.financials.isCashFlowPositive,
      cashRunwayMonths: sim.financials.cashRunwayMonths,
      endingCashBalance: sim.financials.endingCashBalance,
    },
    monteCarloSummary: {
      iterations: sim.monteCarlo.iterations,
      durationMonths: sim.monteCarlo.durationMonths,
      survivalProbability: sim.monteCarlo.survivalProbability,
      probabilityOfCashDepletion: sim.monteCarlo.probabilityOfCashDepletion,
      probabilityOfNegativeMonthlyProfit: sim.monteCarlo.probabilityOfNegativeMonthlyProfit,
      probabilityOfOverallLoss: sim.monteCarlo.probabilityOfOverallLoss,
      averageMonthlyRevenue: sim.monteCarlo.averageMonthlyRevenue,
      medianMonthlyRevenue: sim.monteCarlo.medianMonthlyRevenue,
      averageMonthlyProfit: sim.monteCarlo.averageMonthlyProfit,
      medianMonthlyProfit: sim.monteCarlo.medianMonthlyProfit,
      averageEndingCash: sim.monteCarlo.averageEndingCash,
      medianEndingCash: sim.monteCarlo.medianEndingCash,
      p10EndingCash: sim.monteCarlo.p10EndingCash,
      p90EndingCash: sim.monteCarlo.p90EndingCash,
      expectedRunwayMonths: sim.monteCarlo.expectedRunwayMonths,
      investmentRecoveryProbability: sim.monteCarlo.investmentRecoveryProbability,
    },
    survivalAssessment: sim.survival,
    failurePoints: sim.failurePoints,
    operationalBottlenecks: sim.bottlenecks,
    scenarioComparison: {
      optimistic: {
        monthlyRevenue: sim.scenarios.optimistic.financials.monthlyRevenue,
        monthlyOperatingProfit: sim.scenarios.optimistic.financials.monthlyOperatingProfit,
        survivalProbability: sim.scenarios.optimistic.monteCarlo.survivalProbability,
        endingCash: sim.scenarios.optimistic.monteCarlo.medianEndingCash,
      },
      baseline: {
        monthlyRevenue: sim.scenarios.baseline.financials.monthlyRevenue,
        monthlyOperatingProfit: sim.scenarios.baseline.financials.monthlyOperatingProfit,
        survivalProbability: sim.scenarios.baseline.monteCarlo.survivalProbability,
        endingCash: sim.scenarios.baseline.monteCarlo.medianEndingCash,
      },
      pessimistic: {
        monthlyRevenue: sim.scenarios.pessimistic.financials.monthlyRevenue,
        monthlyOperatingProfit: sim.scenarios.pessimistic.financials.monthlyOperatingProfit,
        survivalProbability: sim.scenarios.pessimistic.monteCarlo.survivalProbability,
        endingCash: sim.scenarios.pessimistic.monteCarlo.medianEndingCash,
      },
    },
  };
}

const recommendationItemSchema = {
  type: Type.OBJECT,
  properties: {
    problemIdentified: { type: Type.STRING },
    recommendedAction: { type: Type.STRING },
    reason: { type: Type.STRING },
    expectedMeasurableImpact: { type: Type.STRING },
    confidenceOrLimitation: { type: Type.STRING },
  },
  required: [
    'problemIdentified',
    'recommendedAction',
    'reason',
    'expectedMeasurableImpact',
    'confidenceOrLimitation',
  ],
};

export async function generateStructuredBusinessAnalysis(
  business: BusinessProfile,
  sim: FullSimulationBundle
): Promise<AiStructuredAnalysis> {
  const ai = createGeminiClient();
  const context = buildGroundedContext(business, sim);
  const model = 'gemini-4-hydrogen';

  const response = await ai.models.generateContent({
    model,
    contents: `Analyze this startup validation simulation and return the structured executive audit.\n\nCOMPUTED SIMULATION DATA:\n${JSON.stringify(context, null, 2)}`,
    config: {
      systemInstruction:
        'You are a senior startup financial analyst and quantitative risk advisor for VentureLens. ' +
        'CRITICAL GROUNDING RULES: You MUST base every number, threshold, probability, and cost reference strictly on the provided COMPUTED SIMULATION DATA JSON. ' +
        'NEVER invent, round inconsistently, or fabricate financial figures that are not directly present or trivially derived from the supplied context. ' +
        'Clearly distinguish computed facts from strategic recommendations. Keep every recommendation crisp, actionable, and honest about model limitations or unverified assumptions.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          executiveAssessment: {
            type: Type.STRING,
            description: 'Concise 3-4 sentence executive viability assessment citing exact computed metrics.',
          },
          mainFinancialRisks: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          reasonsBusinessMayFail: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          assumptionsRequiringVerification: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          costReductionRecommendations: {
            type: Type.ARRAY,
            items: recommendationItemSchema,
          },
          pricingRecommendations: {
            type: Type.ARRAY,
            items: recommendationItemSchema,
          },
          demandImprovementStrategies: {
            type: Type.ARRAY,
            items: recommendationItemSchema,
          },
          capitalManagementRecommendations: {
            type: Type.ARRAY,
            items: recommendationItemSchema,
          },
          operationalImprovementStrategies: {
            type: Type.ARRAY,
            items: recommendationItemSchema,
          },
          prioritizedNextActions: {
            type: Type.ARRAY,
            items: recommendationItemSchema,
          },
        },
        required: [
          'executiveAssessment',
          'mainFinancialRisks',
          'reasonsBusinessMayFail',
          'assumptionsRequiringVerification',
          'costReductionRecommendations',
          'pricingRecommendations',
          'demandImprovementStrategies',
          'capitalManagementRecommendations',
          'operationalImprovementStrategies',
          'prioritizedNextActions',
        ],
      },
    },
  });

  const text = (response.text ?? '').trim();
  if (!text) {
    throw new Error('Gemini returned an empty analysis response.');
  }

  const parsed = JSON.parse(text) as Omit<AiStructuredAnalysis, 'generatedAt' | 'modelUsed'>;
  return {
    ...parsed,
    generatedAt: new Date().toISOString(),
    modelUsed: model,
  };
}

export async function answerBusinessQuestion(params: {
  business: BusinessProfile;
  sim: FullSimulationBundle;
  history: { role: string; content: string }[];
  question: string;
}): Promise<{ answer: string; modelUsed: string }> {
  const ai = createGeminiClient();
  const context = buildGroundedContext(params.business, params.sim);
  const model = 'gemini-4-hydrogen';

  const recentHistory = params.history
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'Founder' : 'Advisor'}: ${m.content}`)
    .join('\n\n');

  const prompt = [
    `COMPUTED SIMULATION CONTEXT:\n${JSON.stringify(context)}`,
    recentHistory ? `RECENT CONVERSATION:\n${recentHistory}` : '',
    `FOUNDER QUESTION:\n${params.question}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      systemInstruction:
        'You are the VentureLens AI Decision Assistant. Answer the founder’s strategic question concisely and quantitatively using ONLY the computed metrics in COMPUTED SIMULATION CONTEXT. ' +
        'Separate "Computed Facts" from "Strategic Suggestions" clearly. If the user asks a what-if (e.g. "What if daily demand drops by 30%?"), show the arithmetic grounded in their exact selling price, variable cost per unit, fixed expenses, and failure thresholds. Never fabricate figures.',
    },
  });

  const answer = (response.text ?? '').trim();
  if (!answer) {
    throw new Error('Gemini returned an empty chat response.');
  }
  return { answer, modelUsed: model };
}
