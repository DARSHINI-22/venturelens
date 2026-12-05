import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AppShell from './components/AppShell';
import { AuthProvider, useAuth } from './context/AuthContext';
import AiAssistantPage from './pages/AiAssistantPage';
import AuthPage from './pages/AuthPage';
import BusinessesPage from './pages/BusinessesPage';
import BusinessInputsPage from './pages/BusinessInputsPage';
import CreateBusinessPage from './pages/CreateBusinessPage';
import DashboardPage from './pages/DashboardPage';
import DecisionOptimizerPage from './pages/DecisionOptimizerPage';
import FailurePointsPage from './pages/FailurePointsPage';
import FinancialAnalysisPage from './pages/FinancialAnalysisPage';
import LandingPage from './pages/LandingPage';
import OperationalRisksPage from './pages/OperationalRisksPage';
import SavedReportsPage from './pages/SavedReportsPage';
import ScenarioComparisonPage from './pages/ScenarioComparisonPage';
import SettingsPage from './pages/SettingsPage';
import SimulationConfigPage from './pages/SimulationConfigPage';
import SurvivalAnalysisPage from './pages/SurvivalAnalysisPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to="/auth" replace />;
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage />} />

          <Route
            path="/app"
            element={
              <ProtectedRoute>
                <AppShell />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="businesses" element={<BusinessesPage />} />
            <Route path="businesses/new" element={<CreateBusinessPage />} />
            <Route path="inputs" element={<BusinessInputsPage />} />
            <Route path="simulate" element={<SimulationConfigPage />} />
            <Route path="financials" element={<FinancialAnalysisPage />} />
            <Route path="survival" element={<SurvivalAnalysisPage />} />
            <Route path="failure-points" element={<FailurePointsPage />} />
            <Route path="operational-risks" element={<OperationalRisksPage />} />
            <Route path="scenarios" element={<ScenarioComparisonPage />} />
            <Route path="ai-assistant" element={<AiAssistantPage />} />
            <Route path="optimizer" element={<DecisionOptimizerPage />} />
            <Route path="reports" element={<SavedReportsPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
