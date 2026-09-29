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

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('smartuni_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [devLoginEnabled, setDevLoginEnabled] = useState<boolean>(true);

  // Bootstrap user from stored token or mock user on startup
  useEffect(() => {
    let isMounted = true;
    const bootstrapAuth = async () => {
      const storedToken = localStorage.getItem('smartuni_token');
      const storedRole = (localStorage.getItem('smartuni_role') as UserRole) || 'student';

      if (storedToken) {
        try {
          const res = await fetch('/api/v1/auth/me', {
            headers: { Authorization: `Bearer ${storedToken}` },
          });
          if (res.ok) {
            const userData: UserProfile = await res.json();
            if (isMounted) {
              setUser(userData);
              setToken(storedToken);
              localStorage.setItem('smartuni_role', userData.role);
            }
          } else {
            // Token expired or invalid
            localStorage.removeItem('smartuni_token');
            if (isMounted) setToken(null);
          }
        } catch {
          // Server offline fallback for demo/dev mode
          if (isMounted && storedToken) {
            setUser(getMockUserByRole(storedRole));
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
          // Dev fallback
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
      const accessToken = data.accessToken || data.access_token;
      const userProfile: UserProfile = data.user;

      localStorage.setItem('smartuni_token', accessToken);
      localStorage.setItem('smartuni_role', userProfile.role);
      setToken(accessToken);
      setUser(userProfile);
    } catch (err: any) {
      // Fallback for demo when backend is offline
      if (err.message?.includes('Failed to fetch') || err.message?.includes('NetworkError')) {
        const role = expectedRole || 'student';
        const mockUser = getMockUserByRole(role);
        const mockToken = `mock-jwt-token-${role}`;
        localStorage.setItem('smartuni_token', mockToken);
        localStorage.setItem('smartuni_role', mockUser.role);
        setToken(mockToken);
        setUser(mockUser);
        return;
      }
      throw err;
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
        const accessToken = data.accessToken || data.access_token;
        const userProfile: UserProfile = data.user;

        localStorage.setItem('smartuni_token', accessToken);
        localStorage.setItem('smartuni_role', userProfile.role);
        setToken(accessToken);
        setUser(userProfile);
        return;
      }
    } catch {
      // Fallthrough to mock
    }

    // Mock fallback
    const mockUser = getMockUserByRole(role);
    const mockToken = `mock-jwt-token-${role}`;
    localStorage.setItem('smartuni_token', mockToken);
    localStorage.setItem('smartuni_role', mockUser.role);
    setToken(mockToken);
    setUser(mockUser);
    setIsLoading(false);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('smartuni_token');
    localStorage.removeItem('smartuni_role');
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
