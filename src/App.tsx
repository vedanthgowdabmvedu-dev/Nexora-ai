import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AppLayout } from './layouts/AppLayout';
import { LandingPage } from './pages/LandingPage';
import {
  EmailVerificationPage,
  ForgotPasswordPage,
  LoginPage,
  ResetPasswordPage,
  SignupPage,
} from './pages/AuthPages';
import { OnboardingPage } from './pages/OnboardingPage';
import { DashboardPage } from './pages/DashboardPage';
import { ChatPage } from './pages/ChatPage';
import { AIToolsPage } from './pages/AIToolsPage';
import {
  BrainstormingPage,
  CodeAssistantPage,
  DocumentAssistantPage,
  ImageUnderstandingPage,
  StudyAssistantPage,
  WriterPage,
} from './pages/tools/AllToolsPages';
import { HistoryPage, ProjectsPage } from './pages/HistoryProjectsPages';
import { ProfilePage, SettingsPage } from './pages/SettingsProfilePages';
import { PricingPage } from './pages/PricingPage';
import { HelpSupportPage, PrivacyPolicyPage, TermsPage } from './pages/LegalSupportPages';

function PricingRoute() {
  const { user } = useAuth();
  if (user) {
    return (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    );
  }
  return <PricingPage />;
}

function HelpRoute() {
  const { user } = useAuth();
  if (user) {
    return (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    );
  }
  return <HelpSupportPage />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Screens */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/verify-email" element={<EmailVerificationPage />} />
              <Route path="/privacy" element={<PrivacyPolicyPage />} />
              <Route path="/terms" element={<TermsPage />} />

              <Route path="/pricing" element={<PricingRoute />}>
                <Route index element={<PricingPage />} />
              </Route>

              <Route path="/help" element={<HelpRoute />}>
                <Route index element={<HelpSupportPage />} />
              </Route>

              {/* Onboarding */}
              <Route
                path="/onboarding"
                element={
                  <ProtectedRoute>
                    <OnboardingPage />
                  </ProtectedRoute>
                }
              />

              {/* Protected Workspace Shell */}
              <Route
                element={
                  <ProtectedRoute>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/chat" element={<ChatPage />} />
                <Route path="/chat/:conversationId" element={<ChatPage />} />
                <Route path="/tools" element={<AIToolsPage />} />
                <Route path="/tools/code" element={<CodeAssistantPage />} />
                <Route path="/tools/writer" element={<WriterPage />} />
                <Route path="/tools/study" element={<StudyAssistantPage />} />
                <Route path="/tools/documents" element={<DocumentAssistantPage />} />
                <Route path="/tools/vision" element={<ImageUnderstandingPage />} />
                <Route path="/tools/brainstorm" element={<BrainstormingPage />} />
                <Route path="/history" element={<HistoryPage />} />
                <Route path="/projects" element={<ProjectsPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
