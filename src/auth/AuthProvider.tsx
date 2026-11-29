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
  login: (identifier: string, password: string, expectedRole?: UserRole, rememberMe?: boolean) => Promise<void>;
  loginWithGoogle: (googleData: {
    email: string;
    name?: string;
    picture?: string;
    role?: UserRole;
    credential?: string;
    rememberMe?: boolean;
  }) => Promise<UserProfile>;
  devLogin: (role: UserRole) => Promise<void>;
  updateAvatar: (avatarUrl: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AUTH_KEYS = ['smartuni_token', 'smartuni_role', 'smartuni_user', 'smartuni_auth_provider'] as const;
const SAVED_GOOGLE_ACCOUNTS_KEY = 'smartuni_saved_google_accounts';

function readStoredAuth(): {
  token: string | null;
  role: UserRole;
  user: UserProfile | null;
  provider: string | null;
  persistent: boolean;
} {
  let token: string | null = null;
  let role: UserRole = 'student';
  let user: UserProfile | null = null;
  let provider: string | null = null;
  let persistent = true;

  try {
    const lsToken = localStorage.getItem('smartuni_token');
    const ssToken = sessionStorage.getItem('smartuni_token');
    persistent = Boolean(lsToken || !ssToken);
    const store = lsToken ? localStorage : sessionStorage;

    token = store.getItem('smartuni_token');
    const rawRole = store.getItem('smartuni_role');
    if (rawRole === 'faculty' || rawRole === 'admin' || rawRole === 'canteen' || rawRole === 'student') {
      role = rawRole;
    }
    const rawUser = store.getItem('smartuni_user');
    if (rawUser) {
      user = JSON.parse(rawUser) as UserProfile;
    }
    provider = store.getItem('smartuni_auth_provider');
  } catch {
    // ignore storage access errors
  }

  return { token, role, user, provider, persistent };
}

function saveStoredAuth(
  token: string,
  userProfile: UserProfile,
  options: { rememberMe?: boolean; provider?: 'google' | null } = {}
) {
  const rememberMe = options.rememberMe ?? true;
  const target = rememberMe ? localStorage : sessionStorage;
  const other = rememberMe ? sessionStorage : localStorage;

  try {
    for (const k of AUTH_KEYS) {
      other.removeItem(k);
    }
    target.setItem('smartuni_token', token);
    target.setItem('smartuni_role', userProfile.role);
    target.setItem('smartuni_user', JSON.stringify(userProfile));
    if (options.provider) {
      target.setItem('smartuni_auth_provider', options.provider);
    } else {
      target.removeItem('smartuni_auth_provider');
    }
  } catch {
    // ignore storage errors
  }
}

function clearStoredAuth() {
  try {
    for (const k of AUTH_KEYS) {
      localStorage.removeItem(k);
      sessionStorage.removeItem(k);
    }
  } catch {
    // ignore
  }
}

function saveGoogleAccountForFuture(userProfile: UserProfile) {
  if (!userProfile?.email) return;
  try {
    const raw = localStorage.getItem(SAVED_GOOGLE_ACCOUNTS_KEY);
    const existing: Array<{
      id: string;
      name: string;
      email: string;
      avatar: string;
      defaultRole: UserRole;
      badge: string;
    }> = raw ? JSON.parse(raw) : [];

    const normalizedEmail = userProfile.email.toLowerCase().trim();
    const roleLabelMap: Record<UserRole, string> = {
      student: 'Student Account',
      faculty: 'Faculty Member',
      admin: 'Campus Admin',
      canteen: 'Canteen Staff',
    };

    const nextEntry = {
      id: `g-saved-${normalizedEmail}`,
      name: userProfile.name,
      email: normalizedEmail,
      avatar: userProfile.avatar,
      defaultRole: userProfile.role,
      badge: roleLabelMap[userProfile.role] || 'Google Account',
    };

    const filtered = Array.isArray(existing)
      ? existing.filter((acc) => acc?.email?.toLowerCase().trim() !== normalizedEmail)
      : [];
    localStorage.setItem(SAVED_GOOGLE_ACCOUNTS_KEY, JSON.stringify([nextEntry, ...filtered].slice(0, 8)));
  } catch {
    // ignore storage errors
  }
}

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
  const initialAuth = readStoredAuth();
  const [user, setUser] = useState<UserProfile | null>(() => {
    if (initialAuth.token) {
      return initialAuth.user || getMockUserByRole(initialAuth.role);
    }
    return null;
  });
  const [token, setToken] = useState<string | null>(() => initialAuth.token);
  const [isLoading, setIsLoading] = useState<boolean>(() => !initialAuth.token);
  const [devLoginEnabled, setDevLoginEnabled] = useState<boolean>(true);

  // Bootstrap/revalidate stored session on startup
  useEffect(() => {
    let isMounted = true;
    const bootstrapAuth = async () => {
      const {
        token: storedToken,
        role: storedRole,
        user: storedUser,
        provider: storedProvider,
        persistent,
      } = readStoredAuth();

      if (storedToken) {
        const isGoogleSession = storedProvider === 'google' || storedToken.includes('google');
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
            const shouldPreserveStoredUser = Boolean(
              storedUser &&
                (isGoogleSession ||
                  (storedUser.email && storedUser.email.toLowerCase() === userData.email?.toLowerCase()))
            );
            const finalUser = shouldPreserveStoredUser && storedUser ? storedUser : userData;

            // If Google user wasn't in backend store yet (e.g. after server restart), re-sync silently
            if (isGoogleSession && storedUser?.email && userData.email?.toLowerCase() !== storedUser.email.toLowerCase()) {
              fetch('/api/v1/auth/google', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  email: storedUser.email,
                  name: storedUser.name,
                  picture: storedUser.avatar,
                  role: storedUser.role,
                }),
              }).catch(() => {});
            }

            saveStoredAuth(storedToken, finalUser, {
              rememberMe: persistent,
              provider: isGoogleSession ? 'google' : null,
            });
            if (isMounted) {
              setUser(finalUser);
              setToken(storedToken);
              window.dispatchEvent(new CustomEvent('smartuni:rolechange', { detail: finalUser.role }));
              window.dispatchEvent(new CustomEvent('smartuni:userupdate', { detail: finalUser }));
            }
          } else {
            const fallbackUser = storedUser || getMockUserByRole(storedRole);
            saveStoredAuth(storedToken, fallbackUser, {
              rememberMe: persistent,
              provider: isGoogleSession ? 'google' : null,
            });
            if (isMounted) {
              setUser(fallbackUser);
              setToken(storedToken);
              window.dispatchEvent(new CustomEvent('smartuni:rolechange', { detail: fallbackUser.role }));
              window.dispatchEvent(new CustomEvent('smartuni:userupdate', { detail: fallbackUser }));
            }
          }
        } catch {
          // Server offline fallback for demo/dev mode
          if (isMounted && storedToken) {
            const fallbackUser = storedUser || getMockUserByRole(storedRole);
            saveStoredAuth(storedToken, fallbackUser, {
              rememberMe: persistent,
              provider: isGoogleSession ? 'google' : null,
            });
            setUser(fallbackUser);
            setToken(storedToken);
            window.dispatchEvent(new CustomEvent('smartuni:rolechange', { detail: fallbackUser.role }));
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

  const login = useCallback(async (identifier: string, password: string, expectedRole?: UserRole, rememberMe = true) => {
    const trimmedId = identifier.trim();
    const trimmedPassword = password.trim();
    if (!trimmedId) {
      throw new Error('Identifier (Email, Roll Number, or Staff ID) is required');
    }
    if (!trimmedPassword) {
      throw new Error('Password is required');
    }

    const resolveRoleFromIdentifier = (): UserRole => {
      if (expectedRole) return expectedRole;
      const idLower = trimmedId.toLowerCase();
      if (idLower.includes('admin') || idLower.includes('sunita') || idLower.startsWith('adm')) return 'admin';
      if (idLower.includes('faculty') || idLower.includes('prof') || idLower.includes('rajesh') || idLower.startsWith('fac')) return 'faculty';
      if (idLower.includes('canteen') || idLower.includes('ramesh') || idLower.startsWith('can')) return 'canteen';
      return 'student';
    };

    const completeLocalLogin = (role: UserRole) => {
      const mockUser = getMockUserByRole(role);
      const mockToken = `smartuni-jwt-${role}-${Date.now()}`;
      saveStoredAuth(mockToken, mockUser, { rememberMe, provider: null });
      setToken(mockToken);
      setUser(mockUser);
      window.dispatchEvent(new CustomEvent('smartuni:rolechange', { detail: mockUser.role }));
      window.dispatchEvent(new CustomEvent('smartuni:userupdate', { detail: mockUser }));
    };

    setIsLoading(true);
    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: trimmedId, password: trimmedPassword, expectedRole }),
      });

      const contentType = res.headers.get('content-type') || '';

      // If static hosting (e.g. Vercel) returns 404/405 or HTML rewrite, use local demo auth
      if (!contentType.includes('application/json') || res.status === 404 || res.status === 405 || res.status >= 500) {
        completeLocalLogin(resolveRoleFromIdentifier());
        return;
      }

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({ detail: 'Authentication failed' }));
        throw new Error(errorData.detail || errorData.message || `Login failed (${res.status})`);
      }

      const data = await res.json();
      const accessToken = data.accessToken || data.access_token || `smartuni-jwt-${data.user?.role || expectedRole || 'student'}-${Date.now()}`;
      const userProfile: UserProfile = data.user || getMockUserByRole(resolveRoleFromIdentifier());

      saveStoredAuth(accessToken, userProfile, { rememberMe, provider: null });
      setToken(accessToken);
      setUser(userProfile);
      window.dispatchEvent(new CustomEvent('smartuni:rolechange', { detail: userProfile.role }));
      window.dispatchEvent(new CustomEvent('smartuni:userupdate', { detail: userProfile }));
    } catch (err: any) {
      // Fallback for demo when server route is unreachable or non-JSON
      if (
        err instanceof SyntaxError ||
        err.message?.includes('Failed to fetch') ||
        err.message?.includes('NetworkError')
      ) {
        completeLocalLogin(resolveRoleFromIdentifier());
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
    rememberMe?: boolean;
  }) => {
    setIsLoading(true);
    const rememberMe = googleData.rememberMe ?? true;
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

      saveStoredAuth(accessToken, userProfile, { rememberMe, provider: 'google' });
      saveGoogleAccountForFuture(userProfile);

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
      saveStoredAuth(fallbackToken, userProfile, { rememberMe, provider: 'google' });
      saveGoogleAccountForFuture(userProfile);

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

        saveStoredAuth(accessToken, userProfile, { rememberMe: true, provider: null });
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
    saveStoredAuth(mockToken, mockUser, { rememberMe: true, provider: null });
    setToken(mockToken);
    setUser(mockUser);
    window.dispatchEvent(new CustomEvent('smartuni:rolechange', { detail: mockUser.role }));
    window.dispatchEvent(new CustomEvent('smartuni:userupdate', { detail: mockUser }));
    setIsLoading(false);
  }, []);

  const updateAvatar = useCallback(async (avatarUrl: string) => {
    const {
      token: storedToken,
      role: storedRole,
      user: storedUser,
      provider: storedProvider,
      persistent,
    } = readStoredAuth();

    const baseUser = user || storedUser || getMockUserByRole(storedRole);
    const updatedUser: UserProfile = {
      ...baseUser,
      avatar: avatarUrl,
    };

    const activeToken = storedToken || `smartuni-jwt-${updatedUser.role}-${Date.now()}`;
    const isGoogleSession = storedProvider === 'google' || activeToken.includes('google');

    saveStoredAuth(activeToken, updatedUser, {
      rememberMe: persistent,
      provider: isGoogleSession ? 'google' : null,
    });
    if (isGoogleSession) {
      saveGoogleAccountForFuture(updatedUser);
    }

    setUser(updatedUser);
    if (!token) {
      setToken(activeToken);
    }
    window.dispatchEvent(new CustomEvent('smartuni:userupdate', { detail: updatedUser }));

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${activeToken}`,
        'x-role': updatedUser.role,
      };
      if (updatedUser.email) {
        headers['x-user-email'] = updatedUser.email;
      }
      await fetch('/api/v1/auth/me', {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ avatar: avatarUrl }),
      });
    } catch {
      // Offline/demo fallback already persisted locally
    }
  }, [user, token]);

  const logout = useCallback(() => {
    clearStoredAuth();
    try {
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
        updateAvatar,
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
