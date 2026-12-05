import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  authApi,
  businessApi,
  extractErrorMessage,
  notificationApi,
  setAuthToken,
  simulationApi,
} from '../lib/api';
import type {
  AppNotification,
  BusinessInputs,
  BusinessProfile,
  FieldConfidenceMap,
  FullSimulationBundle,
  UserProfile,
} from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  authLoading: boolean;
  businesses: BusinessProfile[];
  selectedBusiness: BusinessProfile | null;
  assumptions: BusinessInputs | null;
  confidence: FieldConfidenceMap | null;
  simulations: FullSimulationBundle[];
  latestSimulation: FullSimulationBundle | null;
  notifications: AppNotification[];
  workspaceLoading: boolean;
  simulating: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  enterDemo: () => Promise<void>;
  logout: () => void;
  selectBusiness: (businessId: string) => Promise<void>;
  refreshWorkspace: (preferredBusinessId?: string) => Promise<void>;
  saveAssumptions: (inputs: BusinessInputs, confidence: FieldConfidenceMap) => Promise<void>;
  runSimulation: (payload?: {
    name?: string;
    inputsOverride?: Partial<BusinessInputs>;
    confidenceOverride?: Partial<FieldConfidenceMap>;
  }) => Promise<FullSimulationBundle>;
  markAllNotificationsRead: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<UserProfile | null>>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [businesses, setBusinesses] = useState<BusinessProfile[]>([]);
  const [selectedBusinessId, setSelectedBusinessId] = useState<string | null>(null);
  const [assumptions, setAssumptions] = useState<BusinessInputs | null>(null);
  const [confidence, setConfidence] = useState<FieldConfidenceMap | null>(null);
  const [simulations, setSimulations] = useState<FullSimulationBundle[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [simulating, setSimulating] = useState(false);

  const loadBusinessDetails = useCallback(async (businessId: string) => {
    const [assumpData, simList] = await Promise.all([
      businessApi.getAssumptions(businessId),
      simulationApi.listForBusiness(businessId),
    ]);
    setAssumptions(assumpData.inputs);
    setConfidence(assumpData.confidence);
    setSimulations(simList);
  }, []);

  const refreshWorkspace = useCallback(
    async (preferredBusinessId?: string) => {
      setWorkspaceLoading(true);
      try {
        const [bizList, notifList] = await Promise.all([
          businessApi.list(),
          notificationApi.list(),
        ]);
        setBusinesses(bizList);
        setNotifications(notifList);

        const targetId =
          preferredBusinessId && bizList.some((b) => b.id === preferredBusinessId)
            ? preferredBusinessId
            : selectedBusinessId && bizList.some((b) => b.id === selectedBusinessId)
            ? selectedBusinessId
            : bizList[0]?.id ?? null;

        setSelectedBusinessId(targetId);
        if (targetId) {
          await loadBusinessDetails(targetId);
        } else {
          setAssumptions(null);
          setConfidence(null);
          setSimulations([]);
        }
      } finally {
        setWorkspaceLoading(false);
      }
    },
    [loadBusinessDetails, selectedBusinessId]
  );

  const selectBusiness = useCallback(
    async (businessId: string) => {
      setSelectedBusinessId(businessId);
      setWorkspaceLoading(true);
      try {
        await loadBusinessDetails(businessId);
      } finally {
        setWorkspaceLoading(false);
      }
    },
    [loadBusinessDetails]
  );

  const login = async (email: string, password: string) => {
    setAuthLoading(true);
    try {
      const { token, user: u } = await authApi.login({ email, password });
      setAuthToken(token);
      setUser(u);
      await refreshWorkspace();
    } catch (err) {
      throw new Error(extractErrorMessage(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const register = async (name: string, email: string, password: string) => {
    setAuthLoading(true);
    try {
      const { token, user: u } = await authApi.register({ name, email, password });
      setAuthToken(token);
      setUser(u);
      await refreshWorkspace();
    } catch (err) {
      throw new Error(extractErrorMessage(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const enterDemo = async () => {
    setAuthLoading(true);
    try {
      const { token, user: u } = await authApi.demo();
      setAuthToken(token);
      setUser(u);
      await refreshWorkspace();
    } catch (err) {
      throw new Error(extractErrorMessage(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const logout = () => {
    setAuthToken(null);
    setUser(null);
    setBusinesses([]);
    setSelectedBusinessId(null);
    setAssumptions(null);
    setConfidence(null);
    setSimulations([]);
    setNotifications([]);
  };

  const saveAssumptions = async (
    newInputs: BusinessInputs,
    newConfidence: FieldConfidenceMap
  ) => {
    if (!selectedBusinessId) return;
    const saved = await businessApi.saveAssumptions(selectedBusinessId, newInputs, newConfidence);
    setAssumptions(saved.inputs);
    setConfidence(saved.confidence);
  };

  const runSimulation = async (payload?: {
    name?: string;
    inputsOverride?: Partial<BusinessInputs>;
    confidenceOverride?: Partial<FieldConfidenceMap>;
  }) => {
    if (!selectedBusinessId) {
      throw new Error('Select or create a business profile first.');
    }
    setSimulating(true);
    try {
      const sim = await simulationApi.run(selectedBusinessId, payload);
      await loadBusinessDetails(selectedBusinessId);
      const notifList = await notificationApi.list();
      setNotifications(notifList);
      return sim;
    } catch (err) {
      throw new Error(extractErrorMessage(err));
    } finally {
      setSimulating(false);
    }
  };

  const markAllNotificationsRead = async () => {
    await notificationApi.markAllRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  useEffect(() => {
    // Keep session strictly in memory per security guidelines
  }, []);

  const selectedBusiness =
    businesses.find((b) => b.id === selectedBusinessId) ?? null;
  const latestSimulation = simulations[0] ?? null;

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        businesses,
        selectedBusiness,
        assumptions,
        confidence,
        simulations,
        latestSimulation,
        notifications,
        workspaceLoading,
        simulating,
        login,
        register,
        enterDemo,
        logout,
        selectBusiness,
        refreshWorkspace,
        saveAssumptions,
        runSimulation,
        markAllNotificationsRead,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
