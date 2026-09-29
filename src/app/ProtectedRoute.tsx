import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { UserRole } from '../types';
import { Skeleton } from '../components/ui/Skeleton';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ allowedRoles, children }) => {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center animate-pulse">
          <div className="w-6 h-6 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
        </div>
        <Skeleton className="w-48 h-4 bg-slate-800 rounded" />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  }

  // Role Access Check: If user role isn't in allowedRoles, redirect to user's home portal
  if (!allowedRoles.includes(user.role)) {
    const roleHomeMap: Record<UserRole, string> = {
      student: '/',
      faculty: '/faculty',
      admin: '/admin',
      canteen: '/canteen-staff',
    };
    const targetHome = roleHomeMap[user.role] || '/';
    return <Navigate to={targetHome} replace />;
  }

  return <>{children}</>;
};
