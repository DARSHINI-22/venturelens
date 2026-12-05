import axios from 'axios';
import type {
  AiChatMessage,
  AiStructuredAnalysis,
  AppNotification,
  BusinessInputs,
  BusinessProfile,
  DecisionOptionResult,
  FailurePoints,
  FieldConfidenceMap,
  FinancialMetrics,
  FullSimulationBundle,
  ScenarioComparisonResult,
  UserProfile,
} from '../types';

let memoryAuthToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return memoryAuthToken;
}

export const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  if (memoryAuthToken) {
    config.headers.Authorization = `Bearer ${memoryAuthToken}`;
  }
  return config;
});

export function extractErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const serverMsg = err.response?.data?.error;
    if (typeof serverMsg === 'string' && serverMsg.trim()) return serverMsg;
    return err.message;
  }
  if (err instanceof Error) return err.message;
  return 'An unexpected error occurred.';
}

export const authApi = {
  register: async (payload: { name: string; email: string; password: string }) => {
    const { data } = await api.post<{ token: string; user: UserProfile }>('/auth/register', payload);
    return data;
  },
  login: async (payload: { email: string; password: string }) => {
    const { data } = await api.post<{ token: string; user: UserProfile }>('/auth/login', payload);
    return data;
  },
  demo: async () => {
    const { data } = await api.post<{ token: string; user: UserProfile }>('/auth/demo');
    return data;
  },
  me: async () => {
    const { data } = await api.get<{ user: UserProfile }>('/auth/me');
    return data.user;
  },
  updateSettings: async (payload: {
    name?: string;
    defaultIterations?: number;
    newPassword?: string;
  }) => {
    const { data } = await api.patch<{ user: UserProfile }>('/settings/profile', payload);
    return data.user;
  },
};

export const businessApi = {
  list: async () => {
    const { data } = await api.get<{ businesses: BusinessProfile[] }>('/businesses');
    return data.businesses;
  },
  create: async (payload: Omit<BusinessProfile, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
    const { data } = await api.post<{ business: BusinessProfile }>('/businesses', payload);
    return data.business;
  },
  update: async (
    id: string,
    payload: Partial<Omit<BusinessProfile, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>
  ) => {
    const { data } = await api.put<{ business: BusinessProfile }>(`/businesses/${id}`, payload);
    return data.business;
  },
  remove: async (id: string) => {
    await api.delete(`/businesses/${id}`);
  },
  getAssumptions: async (businessId: string) => {
    const { data } = await api.get<{
      inputs: BusinessInputs;
      confidence: FieldConfidenceMap;
      updatedAt: string;
    }>(`/businesses/${businessId}/assumptions`);
    return data;
  },
  saveAssumptions: async (
    businessId: string,
    inputs: BusinessInputs,
    confidence: FieldConfidenceMap
  ) => {
    const { data } = await api.put<{
      inputs: BusinessInputs;
      confidence: FieldConfidenceMap;
      updatedAt: string;
      previewFinancials: FinancialMetrics;
    }>(`/businesses/${businessId}/assumptions`, { inputs, confidence });
    return data;
  },
};

export const simulationApi = {
  run: async (
    businessId: string,
    payload?: {
      name?: string;
      inputsOverride?: Partial<BusinessInputs>;
      confidenceOverride?: Partial<FieldConfidenceMap>;
    }
  ) => {
    const { data } = await api.post<{ simulation: FullSimulationBundle }>(
      `/businesses/${businessId}/simulate`,
      payload ?? {}
    );
    return data.simulation;
  },
  listForBusiness: async (businessId: string) => {
    const { data } = await api.get<{ simulations: FullSimulationBundle[] }>(
      `/businesses/${businessId}/simulations`
    );
    return data.simulations;
  },
  listAllReports: async () => {
    const { data } = await api.get<{
      reports: Array<{ businessName: string; simulation: FullSimulationBundle }>;
    }>('/simulations');
    return data.reports;
  },
  deleteReport: async (simId: string) => {
    await api.delete(`/simulations/${simId}`);
  },
  sensitivity: async (businessId: string, inputs: BusinessInputs) => {
    const { data } = await api.post<{
      financials: FinancialMetrics;
      failurePoints: FailurePoints;
    }>(`/businesses/${businessId}/sensitivity`, { inputs });
    return data;
  },
  customScenarios: async (
    businessId: string,
    customScenarios: Array<{
      name: string;
      demandMultiplier: number;
      priceMultiplier: number;
      variableCostMultiplier: number;
      fixedCostMultiplier: number;
      growthDelta: number;
    }>
  ) => {
    const { data } = await api.post<{ scenarios: ScenarioComparisonResult }>(
      `/businesses/${businessId}/scenarios/custom`,
      { customScenarios }
    );
    return data.scenarios;
  },
  optimize: async (
    businessId: string,
    payload: {
      objective: 'survival' | 'profit' | 'runway';
      customOption?: {
        label: string;
        priceDeltaPct: number;
        demandDeltaPct: number;
        varCostDeltaPct: number;
        fixedCostDeltaPct: number;
        capitalDelta: number;
        capacityDeltaPct: number;
      };
    }
  ) => {
    const { data } = await api.post<{
      objective: 'survival' | 'profit' | 'runway';
      results: DecisionOptionResult[];
    }>(`/businesses/${businessId}/optimize`, payload);
    return data;
  },
};

export const aiApi = {
  getHistory: async (businessId: string) => {
    const { data } = await api.get<{
      analysis: AiStructuredAnalysis | null;
      simulationId: string | null;
      chats: AiChatMessage[];
    }>(`/businesses/${businessId}/ai`);
    return data;
  },
  analyze: async (businessId: string, simulationId?: string) => {
    const { data } = await api.post<{ analysis: AiStructuredAnalysis; simulationId: string }>(
      `/businesses/${businessId}/ai/analyze`,
      { simulationId }
    );
    return data;
  },
  chat: async (businessId: string, question: string) => {
    const { data } = await api.post<{
      userMessage: AiChatMessage;
      assistantMessage: AiChatMessage;
      modelUsed: string;
    }>(`/businesses/${businessId}/ai/chat`, { question });
    return data;
  },
  clearChat: async (businessId: string) => {
    await api.delete(`/businesses/${businessId}/ai/chat`);
  },
};

export const notificationApi = {
  list: async () => {
    const { data } = await api.get<{ notifications: AppNotification[] }>('/notifications');
    return data.notifications;
  },
  markAllRead: async () => {
    await api.post('/notifications/read-all');
  },
};
