// src/Routes.jsx
import React from "react";
import { BrowserRouter, Routes as RouterRoutes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import ScrollToTop from "components/ScrollToTop";
import ErrorBoundary from "components/ErrorBoundary";
import EnhancedFloatingChatbot from "components/EnhancedFloatingChatbot";

// Page imports
import AuthenticationLoginRegister from "pages/authentication-login-register";
import DashboardHome from "pages/dashboard-home";
import AIConfiguration from "pages/ai-configuration";
import DocumentManagement from "pages/document-management";
import ChatInterface from "pages/chat-interface";
import Agents from "pages/agents";
import MonitoringDashboard from "pages/agents/MonitoringDashboard";
import ExpertiseGroups from "pages/expertise/ExpertiseGroupsPage";
import ConversationHistory from "pages/conversation-history";
import AnalyticsDashboard from "pages/analytics/AnalyticsDashboard";
import VoiceSettingsControls from "pages/voice-settings-controls";

import SecuritySettings from "pages/security-settings/SecuritySettings";
import WidgetChat from "pages/WidgetChat";
import NotFound from "pages/NotFound";


// Protected Route component
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm text-text-secondary">Loading...</p>
        </div>
      </div>
    );
  }

  return user ? children : <Navigate to="/authentication-login-register" replace />;
};

// Public Route component (redirects to dashboard if already authenticated)
const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm text-text-secondary">Loading...</p>
        </div>
      </div>
    );
  }

  return user ? <Navigate to="/dashboard-home" replace /> : children;
};

const Routes = () => {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <ScrollToTop />
        <RouterRoutes>
          {/* Public Routes */}
          <Route
            path="/authentication-login-register"
            element={
              <PublicRoute>
                <AuthenticationLoginRegister />
              </PublicRoute>
            }
          />

          {/* Public Widget Route - No auth needed */}
          <Route path="/widget/chat" element={<WidgetChat />} />

          {/* Protected Routes */}
          <Route
            path="/dashboard-home"
            element={
              <ProtectedRoute>
                <DashboardHome />
              </ProtectedRoute>
            }
          />
          <Route
            path="/ai-configuration"
            element={
              <ProtectedRoute>
                <AIConfiguration />
              </ProtectedRoute>
            }
          />
          <Route
            path="/document-management"
            element={
              <ProtectedRoute>
                <DocumentManagement />
              </ProtectedRoute>
            }
          />
          <Route
            path="/chat-interface"
            element={
              <ProtectedRoute>
                <ChatInterface />
              </ProtectedRoute>
            }
          />
          <Route
            path="/conversation-history"
            element={
              <ProtectedRoute>
                <ConversationHistory />
              </ProtectedRoute>
            }
          />
          <Route
            path="/agents"
            element={
              <ProtectedRoute>
                <Agents />
              </ProtectedRoute>
            }
          />
          <Route
            path="/expertise-groups"
            element={
              <ProtectedRoute>
                <ExpertiseGroups />
              </ProtectedRoute>
            }
          />
          <Route
            path="/agents/monitoring"
            element={
              <ProtectedRoute>
                <MonitoringDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/voice-settings-controls"
            element={
              <ProtectedRoute>
                <VoiceSettingsControls />
              </ProtectedRoute>
            }
          />
          <Route
            path="/analytics"
            element={
              <ProtectedRoute>
                <AnalyticsDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/security-settings"
            element={
              <ProtectedRoute>
                <SecuritySettings />
              </ProtectedRoute>
            }
          />



          {/* Root redirect */}
          <Route
            path="/"
            element={
              <Navigate to="/dashboard-home" replace />
            }
          />

          {/* Catch all */}
          <Route path="*" element={<NotFound />} />
        </RouterRoutes>
        <EnhancedFloatingChatbot />
      </ErrorBoundary>
    </BrowserRouter>
  );
};

export default Routes;