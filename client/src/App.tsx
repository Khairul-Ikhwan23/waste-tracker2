// client/src/App.tsx
import { useState, useLayoutEffect, useCallback } from "react";
import { Router, Route, Switch } from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { UserProvider } from "@/contexts/UserContext";
import { NotificationProvider } from "@/contexts/NotificationContext";

import CustomerDashboard    from "@/pages/customer-dashboard";
import OperatorDashboard    from "@/pages/operator-dashboard";
import BioFieldDashboardPage from "@/pages/biofield-dashboard";
import BioFieldPaymentsPage from "@/pages/biofield-payments";
import AdminDashboard       from "@/pages/admin-dashboard";
import Payments             from "@/pages/payments";
import NotFound             from "@/pages/not-found";
import SplashScreen         from "@/components/SplashScreen";
import LoginPage            from "@/pages/login";
import RegisterPage         from "@/pages/register";
import LogoutPage           from "@/pages/logout";
import { ProtectedRoute }   from "@/components/ProtectedRoute";
import RoleBasedRedirect    from "@/components/RoleBasedRedirect";

/**
 * A simple hash-based location hook for Wouter.
 * It keeps window.location.hash (minus the leading '#') in sync with Wouter.
 */
function useHashLocation(): [string, (to: string) => void] {
  const [path, setPath] = useState(() => window.location.hash.slice(1) || "/");

  useLayoutEffect(() => {
    const onHashChange = () => {
      setPath(window.location.hash.slice(1) || "/");
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const navigate = useCallback((to: string) => {
    window.location.hash = to;
  }, []);

  return [path, navigate];
}

function RouterComponent() {
  return (
    <Router hook={useHashLocation}>
      <Switch>
        <Route path="/login" component={LoginPage} />
        <Route path="/register" component={RegisterPage} />
        <Route path="/logout" component={LogoutPage} />
        
        {/* All protected routes are wrapped with RoleBasedRedirect */}
        <Route path="/" component={() => (
          <ProtectedRoute>
            <RoleBasedRedirect>
              <div>Redirecting...</div>
            </RoleBasedRedirect>
          </ProtectedRoute>
        )} />
        
        <Route path="/customer" component={() => (
          <ProtectedRoute>
            <RoleBasedRedirect>
              <CustomerDashboard />
            </RoleBasedRedirect>
          </ProtectedRoute>
        )} />
        
        <Route path="/operator" component={() => (
          <ProtectedRoute>
            <RoleBasedRedirect>
              <OperatorDashboard />
            </RoleBasedRedirect>
          </ProtectedRoute>
        )} />
        
        <Route path="/biofield" component={() => (
          <ProtectedRoute>
            <RoleBasedRedirect>
              <BioFieldDashboardPage />
            </RoleBasedRedirect>
          </ProtectedRoute>
        )} />
        
        <Route path="/admin" component={() => (
          <ProtectedRoute>
            <RoleBasedRedirect>
              <AdminDashboard />
            </RoleBasedRedirect>
          </ProtectedRoute>
        )} />
        
        <Route path="/payments" component={() => (
          <ProtectedRoute>
            <RoleBasedRedirect>
              <Payments />
            </RoleBasedRedirect>
          </ProtectedRoute>
        )} />
        
        <Route path="/biofield-payments" component={() => (
          <ProtectedRoute>
            <RoleBasedRedirect>
              <BioFieldPaymentsPage />
            </RoleBasedRedirect>
          </ProtectedRoute>
        )} />
        
        <Route component={NotFound} />
      </Switch>
    </Router>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <UserProvider>
        <NotificationProvider>
          <TooltipProvider>
            <SplashScreen />
            <Toaster />
            <RouterComponent />
          </TooltipProvider>
        </NotificationProvider>
      </UserProvider>
    </QueryClientProvider>
  );
}
