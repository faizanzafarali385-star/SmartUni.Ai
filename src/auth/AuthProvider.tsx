import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { UserProfile, UserRole } from '../types';
import {
  MOCK_STUDENT,
  MOCK_FACULTY,
  MOCK_ADMIN,
  MOCK_CANTEEN_STAFF,
} from '../mock/campusData';

interface AuthContextType {
  user: UserProfile | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  devLoginEnabled: boolean;
  login: (identifier: string, password: string, expectedRole?: UserRole) => Promise<void>;
  loginWithGoogle: (googleData: {
    email: string;
    name?: string;
    picture?: string;
    role?: UserRole;
    credential?: string;
  }) => Promise<UserProfile>;
  devLogin: (role: UserRole) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function getMockUserByRole(role: UserRole): UserProfile {
  switch (role) {
    case 'faculty':
      return MOCK_FACULTY;
    case 'admin':
      return MOCK_ADMIN;
    case 'canteen':
      return MOCK_CANTEEN_STAFF;
    case 'student':
    default:
      return MOCK_STUDENT;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem('smartuni_token');
    } catch {
      return null;
    }
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [devLoginEnabled, setDevLoginEnabled] = useState<boolean>(true);

  // Bootstrap user from stored token or mock user on startup
  useEffect(() => {
    let isMounted = true;
    const bootstrapAuth = async () => {
      let storedToken: string | null = null;
      let storedRole: UserRole = 'student';
      let storedUser: UserProfile | null = null;
      try {
        storedToken = localStorage.getItem('smartuni_token');
        const role = localStorage.getItem('smartuni_role');
        if (role === 'faculty' || role === 'admin' || role === 'canteen' || role === 'student') {
          storedRole = role as UserRole;
        }
        const u = localStorage.getItem('smartuni_user');
        if (u) {
          storedUser = JSON.parse(u) as UserProfile;
        }
      } catch {
        // ignore
      }

      if (storedToken) {
        try {
          const headers: Record<string, string> = {
            Authorization: `Bearer ${storedToken}`,
            'x-role': storedRole,
          };
          if (storedUser?.email) {
            headers['x-user-email'] = storedUser.email;
          }
          const res = await fetch('/api/v1/auth/me', { headers });
          if (res.ok) {
            const userData: UserProfile = await res.json();
            const finalUser = storedUser && storedUser.role === userData.role && storedToken.includes('google')
              ? storedUser
              : userData;
            if (isMounted) {
              setUser(finalUser);
              setToken(storedToken);
              localStorage.setItem('smartuni_role', finalUser.role);
              window.dispatchEvent(new CustomEvent('smartuni:rolechange', { detail: finalUser.role }));
              window.dispatchEvent(new CustomEvent('smartuni:userupdate', { detail: finalUser }));
            }
          } else {
            const fallbackUser = storedUser || getMockUserByRole(storedRole);
            const fallbackToken = `smartuni-jwt-${storedRole}-${Date.now()}`;
            localStorage.setItem('smartuni_token', fallbackToken);
            localStorage.setItem('smartuni_role', storedRole);
            if (isMounted) {
              setUser(fallbackUser);
              setToken(fallbackToken);
              window.dispatchEvent(new CustomEvent('smartuni:rolechange', { detail: storedRole }));
              window.dispatchEvent(new CustomEvent('smartuni:userupdate', { detail: fallbackUser }));
            }
          }
        } catch {
          // Server offline fallback for demo/dev mode
          if (isMounted && storedToken) {
            const fallbackUser = storedUser || getMockUserByRole(storedRole);
            setUser(fallbackUser);
            window.dispatchEvent(new CustomEvent('smartuni:rolechange', { detail: storedRole }));
            window.dispatchEvent(new CustomEvent('smartuni:userupdate', { detail: fallbackUser }));
          }
        }
      } else {
        // No stored token: check auth status
        try {
          const statusRes = await fetch('/api/v1/auth/status');
          if (statusRes.ok) {
            const data = await statusRes.json();
            if (isMounted) setDevLoginEnabled(!!data.devLoginEnabled);
          }
        } catch {
          if (isMounted) setDevLoginEnabled(true);
        }
      }

      if (isMounted) setIsLoading(false);
    };

    bootstrapAuth();
    return () => {
      isMounted = false;
    };
  }, []);

  const login = useCallback(async (identifier: string, password: string, expectedRole?: UserRole) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password, expectedRole }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({ detail: 'Authentication failed' }));
        throw new Error(errorData.detail || errorData.message || `Login failed (${res.status})`);
      }

      const data = await res.json();
      const accessToken = data.accessToken || data.access_token || `smartuni-jwt-${data.user?.role || expectedRole || 'student'}-${Date.now()}`;
      const userProfile: UserProfile = data.user || getMockUserByRole(expectedRole || 'student');

      localStorage.setItem('smartuni_token', accessToken);
      localStorage.setItem('smartuni_role', userProfile.role);
      localStorage.setItem('smartuni_user', JSON.stringify(userProfile));
      localStorage.removeItem('smartuni_auth_provider');
      setToken(accessToken);
      setUser(userProfile);
      window.dispatchEvent(new CustomEvent('smartuni:rolechange', { detail: userProfile.role }));
      window.dispatchEvent(new CustomEvent('smartuni:userupdate', { detail: userProfile }));
    } catch (err: any) {
      // Fallback for demo when server route encounters network issue
      if (err.message?.includes('Failed to fetch') || err.message?.includes('NetworkError')) {
        const role = expectedRole || 'student';
        const mockUser = getMockUserByRole(role);
        const mockToken = `smartuni-jwt-${role}-${Date.now()}`;
        localStorage.setItem('smartuni_token', mockToken);
        localStorage.setItem('smartuni_role', mockUser.role);
        setToken(mockToken);
        setUser(mockUser);
        window.dispatchEvent(new CustomEvent('smartuni:rolechange', { detail: mockUser.role }));
        return;
      }
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loginWithGoogle = useCallback(async (googleData: {
    email: string;
    name?: string;
    picture?: string;
    role?: UserRole;
    credential?: string;
  }) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/v1/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(googleData),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({ detail: 'Google authentication failed' }));
        throw new Error(errorData.detail || errorData.message || 'Google sign-in failed');
      }

      const data = await res.json();
      const accessToken = data.accessToken || data.access_token || `smartuni-google-${data.user?.role || googleData.role || 'student'}-${Date.now()}`;
      const userProfile: UserProfile = data.user;

      localStorage.setItem('smartuni_token', accessToken);
      localStorage.setItem('smartuni_role', userProfile.role);
      localStorage.setItem('smartuni_user', JSON.stringify(userProfile));
      localStorage.setItem('smartuni_auth_provider', 'google');

      setToken(accessToken);
      setUser(userProfile);
      window.dispatchEvent(new CustomEvent('smartuni:rolechange', { detail: userProfile.role }));
      window.dispatchEvent(new CustomEvent('smartuni:userupdate', { detail: userProfile }));
      return userProfile;
    } catch {
      // Local fallback
      const targetRole = googleData.role || 'student';
      const userName = googleData.name || googleData.email.split('@')[0] || 'Google User';
      const userProfile: UserProfile = {
        id: `${targetRole.toUpperCase().slice(0, 3)}-${Math.floor(1000 + Math.random() * 9000)}`,
        name: userName,
        email: googleData.email,
        role: targetRole,
        avatar: googleData.picture || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(userName)}`,
        phone: '+91 98765 43210',
        department: targetRole === 'canteen' ? 'Central Food Court Operations' : 'Computer Science & Engineering',
        ...(targetRole === 'student' && {
          rollNumber: `0827CS22${Math.floor(1000 + Math.random() * 9000).toString().slice(0, 4)}`,
          enrollmentId: `ENR-2022-CSE-${Math.floor(1000 + Math.random() * 9000)}`,
          semester: 6,
          program: 'B.Tech Computer Science & Engineering',
          batch: '2022-2026',
          cgpa: 8.75,
        }),
        ...(targetRole === 'faculty' && {
          designation: 'Associate Professor & Lab Director',
          assignedCourses: ['CS601: Distributed Systems', 'CS602: Cloud Computing'],
        }),
      };

      const fallbackToken = `smartuni-google-jwt-${targetRole}-${Date.now()}`;
      localStorage.setItem('smartuni_token', fallbackToken);
      localStorage.setItem('smartuni_role', userProfile.role);
      localStorage.setItem('smartuni_user', JSON.stringify(userProfile));
      localStorage.setItem('smartuni_auth_provider', 'google');

      setToken(fallbackToken);
      setUser(userProfile);
      window.dispatchEvent(new CustomEvent('smartuni:rolechange', { detail: userProfile.role }));
      window.dispatchEvent(new CustomEvent('smartuni:userupdate', { detail: userProfile }));
      return userProfile;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const devLogin = useCallback(async (role: UserRole) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/v1/auth/dev-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });

      if (res.ok) {
        const data = await res.json();
        const accessToken = data.accessToken || data.access_token || `smartuni-jwt-${role}-${Date.now()}`;
        const userProfile: UserProfile = data.user || getMockUserByRole(role);

        localStorage.setItem('smartuni_token', accessToken);
        localStorage.setItem('smartuni_role', userProfile.role);
        localStorage.setItem('smartuni_user', JSON.stringify(userProfile));
        localStorage.removeItem('smartuni_auth_provider');
        setToken(accessToken);
        setUser(userProfile);
        window.dispatchEvent(new CustomEvent('smartuni:rolechange', { detail: userProfile.role }));
        window.dispatchEvent(new CustomEvent('smartuni:userupdate', { detail: userProfile }));
        return;
      }
    } catch {
      // Fallthrough to mock
    } finally {
      setIsLoading(false);
    }

    // Mock fallback
    const mockUser = getMockUserByRole(role);
    const mockToken = `smartuni-jwt-${role}-${Date.now()}`;
    localStorage.setItem('smartuni_token', mockToken);
    localStorage.setItem('smartuni_role', mockUser.role);
    localStorage.setItem('smartuni_user', JSON.stringify(mockUser));
    localStorage.removeItem('smartuni_auth_provider');
    setToken(mockToken);
    setUser(mockUser);
    window.dispatchEvent(new CustomEvent('smartuni:rolechange', { detail: mockUser.role }));
    window.dispatchEvent(new CustomEvent('smartuni:userupdate', { detail: mockUser }));
    setIsLoading(false);
  }, []);

  const logout = useCallback(() => {
    try {
      localStorage.removeItem('smartuni_token');
      localStorage.removeItem('smartuni_role');
      localStorage.removeItem('smartuni_user');
      localStorage.removeItem('smartuni_auth_provider');
      fetch('/api/v1/auth/logout', { method: 'POST' }).catch(() => {});
    } catch {
      // ignore
    }
    setToken(null);
    setUser(null);
    window.dispatchEvent(new CustomEvent('smartuni:rolechange', { detail: 'student' }));
    window.dispatchEvent(new CustomEvent('smartuni:userupdate', { detail: null }));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user,
        isLoading,
        devLoginEnabled,
        login,
        loginWithGoogle,
        devLogin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
