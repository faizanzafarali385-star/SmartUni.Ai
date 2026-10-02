import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { UserProfile, UserRole } from '../types';

interface AuthContextType {
  user: UserProfile | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  devLoginEnabled: boolean;
  login: (identifier: string, password: string, expectedRole?: UserRole) => Promise<void>;
  devLogin: (role: UserRole) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_TOKEN_KEY = 'smartuni_token';
const STORAGE_USER_KEY = 'smartuni_user';
const STORAGE_ROLE_KEY = 'smartuni_role';

function readStoredUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem(STORAGE_USER_KEY);
    return raw ? (JSON.parse(raw) as UserProfile) : null;
  } catch {
    return null;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Restore user instantly from localStorage — no loading spinner needed
  const [user, setUser] = useState<UserProfile | null>(() => readStoredUser());
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(STORAGE_TOKEN_KEY));
  const [isLoading] = useState<boolean>(false); // Always false — session is restored synchronously
  const [devLoginEnabled, setDevLoginEnabled] = useState<boolean>(true);

  // Background: fetch dev-login status (non-blocking)
  useEffect(() => {
    fetch('/api/v1/auth/status')
      .then((r) => r.json())
      .then((data) => setDevLoginEnabled(!!data.devLoginEnabled))
      .catch(() => setDevLoginEnabled(true));
  }, []);

  const persistSession = (accessToken: string, userProfile: UserProfile) => {
    localStorage.setItem(STORAGE_TOKEN_KEY, accessToken);
    localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(userProfile));
    localStorage.setItem(STORAGE_ROLE_KEY, userProfile.role);
    setToken(accessToken);
    setUser(userProfile);
  };

  const login = useCallback(async (identifier: string, password: string, expectedRole?: UserRole) => {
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
      persistSession(data.accessToken || data.access_token, data.user);
    } catch (err: any) {
      // Network offline fallback for demo
      if (err.message?.includes('Failed to fetch') || err.message?.includes('NetworkError')) {
        const role = expectedRole || 'student';
        const mockUser = getMockUserByRole(role);
        persistSession(`mock-jwt-token-${role}`, mockUser);
        return;
      }
      throw err;
    }
  }, []);

  const devLogin = useCallback(async (role: UserRole) => {
    try {
      const res = await fetch('/api/v1/auth/dev-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      if (res.ok) {
        const data = await res.json();
        persistSession(data.accessToken || data.access_token, data.user);
        return;
      }
    } catch {
      // Fallthrough to mock
    }
    // Mock fallback
    const mockUser = getMockUserByRole(role);
    persistSession(`mock-jwt-token-${role}`, mockUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_TOKEN_KEY);
    localStorage.removeItem(STORAGE_USER_KEY);
    localStorage.removeItem(STORAGE_ROLE_KEY);
    setToken(null);
    setUser(null);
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

// Helper mock profile generator
function getMockUserByRole(role: UserRole): UserProfile {
  switch (role) {
    case 'faculty':
      return {
        id: '00000000-0000-0000-0000-000000000002',
        name: 'Prof. Rajesh Sharma',
        email: 'rajesh.sharma@smartuni.edu.in',
        role: 'faculty',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        department: 'Computer Science & Engineering',
        designation: 'Associate Professor & Lab Director',
        assignedCourses: ['CS601: Distributed Systems', 'CS603: Machine Learning & NLP'],
        cabinNumber: 'Academic Block A - Room 412',
      };
    case 'admin':
      return {
        id: '00000000-0000-0000-0000-000000000003',
        name: 'Dr. Sunita Verma',
        email: 'sunita.verma@smartuni.edu.in',
        role: 'admin',
        avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
        department: 'Academic Affairs & Digital Governance',
        designation: 'Dean of Academics & Controller of Examinations',
      };
    case 'canteen':
      return {
        id: '00000000-0000-0000-0000-000000000004',
        name: 'Ramesh Kumar',
        email: 'ramesh.canteen@smartuni.edu.in',
        role: 'canteen',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
        department: 'University Central Food Court',
        designation: 'Head Chef & Kitchen Operations Lead',
      };
    case 'student':
    default:
      return {
        id: '00000000-0000-0000-0000-000000000001',
        name: 'Faizan Ali',
        email: 'faizan.ali@smartuni.edu.in',
        role: 'student',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        phone: '+91 98765 43210',
        department: 'Computer Science & Engineering',
        rollNumber: '0827CS221045',
        enrollmentId: 'ENR-2022-CSE-0145',
        semester: 6,
        program: 'Bachelor of Technology (Computer Science)',
        batch: '2022 - 2026',
        cgpa: 8.74,
        hostelRoom: 'Block B - Room 304 (Bed 1)',
        busRoute: 'Route #4 (North Campus Express)',
      };
  }
}
