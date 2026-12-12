import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { AppSettingsProvider } from "@/context/AppSettingsContext";
import { NotificationProvider } from "@/context/NotificationContext";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppLayout } from "@/components/layout/AppLayout";
import { LoginPage } from "@/pages/LoginPage";
import { InternPracticePage } from "@/pages/InternPracticePage";
import { MentorProfilePage } from "@/pages/MentorProfilePage";
import { ProfilePage } from "@/pages/ProfilePage";
import { HrDashboardPage } from "@/pages/HrDashboardPage";
import { InternsListPage } from "@/pages/InternsListPage";
import { InternDetailPage } from "@/pages/InternDetailPage";
import { MentorsListPage } from "@/pages/MentorsListPage";
import { ReportsPage } from "@/pages/ReportsPage";
import { DictionariesPage } from "@/pages/DictionariesPage";
import { MentorPlanningPage } from "@/pages/MentorPlanningPage";
import { SupportPage } from "@/pages/SupportPage";
import type { UserRole } from "@/types/domain";

function RoleHomeRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === "hr") return <Navigate to="/dashboard" replace />;
  if (user.role === "mentor") return <Navigate to="/interns" replace />;
  return <Navigate to="/practice" replace />;
}

function RequireAuth({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <RoleHomeRedirect />;
  }
  return <>{children}</>;
}

export function AppRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <RoleHomeRedirect /> : <LoginPage />} />

      <Route
        element={
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        }
      >
        <Route path="/" element={<RoleHomeRedirect />} />

        {/* Intern routes */}
        <Route
          path="/practice"
          element={
            <RequireAuth allowedRoles={["intern"]}>
              <InternPracticePage />
            </RequireAuth>
          }
        />
        <Route
          path="/mentor"
          element={
            <RequireAuth allowedRoles={["intern"]}>
              <MentorProfilePage />
            </RequireAuth>
          }
        />

        {/* Shared Mentor + HR routes */}
        <Route
          path="/interns"
          element={
            <RequireAuth allowedRoles={["mentor", "hr"]}>
              <InternsListPage />
            </RequireAuth>
          }
        />
        <Route
          path="/interns/:id"
          element={
            <RequireAuth allowedRoles={["mentor", "hr"]}>
              <InternDetailPage />
            </RequireAuth>
          }
        />

        {/* Mentor routes */}
        <Route
          path="/planning"
          element={
            <RequireAuth allowedRoles={["mentor"]}>
              <MentorPlanningPage />
            </RequireAuth>
          }
        />

        {/* HR routes */}
        <Route
          path="/dashboard"
          element={
            <RequireAuth allowedRoles={["hr"]}>
              <HrDashboardPage />
            </RequireAuth>
          }
        />
        <Route
          path="/mentors"
          element={
            <RequireAuth allowedRoles={["hr"]}>
              <MentorsListPage />
            </RequireAuth>
          }
        />
        <Route
          path="/mentors/:id"
          element={
            <RequireAuth allowedRoles={["hr", "mentor"]}>
              <MentorProfilePage />
            </RequireAuth>
          }
        />
        <Route
          path="/reports"
          element={
            <RequireAuth allowedRoles={["hr"]}>
              <ReportsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/dictionaries"
          element={
            <RequireAuth allowedRoles={["hr"]}>
              <DictionariesPage />
            </RequireAuth>
          }
        />

        {/* Common authenticated routes */}
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/support" element={<SupportPage />} />
      </Route>

      <Route path="*" element={<RoleHomeRedirect />} />
    </Routes>
  );
}

export default function App() {
  return (
    <TooltipProvider delayDuration={200}>
      <AppSettingsProvider>
        <AuthProvider>
          <NotificationProvider>
            <BrowserRouter>
              <AppRoutes />
            </BrowserRouter>
            <Toaster position="top-right" richColors closeButton />
          </NotificationProvider>
        </AuthProvider>
      </AppSettingsProvider>
    </TooltipProvider>
  );
}
