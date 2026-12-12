import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, Manager, UserRole } from '../types.js';
import { apiRequest, setAuthToken, removeAuthToken, getAuthToken } from '../lib/api.js';
import { useToast } from './ToastContext.js';

interface AuthContextType {
  user: User | Manager | null;
  role: UserRole | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<UserRole>;
  register: (name: string, email: string, pass: string, phone?: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<User>) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | Manager | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [token, setTokenState] = useState<string | null>(getAuthToken());
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const { success, error: toastError } = useToast();

  const fetchCurrentUser = useCallback(async () => {
    const currentToken = getAuthToken();
    if (!currentToken) {
      setUser(null);
      setRole(null);
      setIsLoading(false);
      return;
    }

    try {
      const data = await apiRequest<{ user: User | Manager; role: UserRole }>('/auth/me');
      setUser(data.user);
      setRole(data.role);
    } catch {
      removeAuthToken();
      setUser(null);
      setRole(null);
      setTokenState(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  const login = async (email: string, pass: string): Promise<UserRole> => {
    try {
      const data = await apiRequest<{ token: string; user: User | Manager; role: UserRole }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password: pass }),
      });
      setAuthToken(data.token);
      setTokenState(data.token);
      setUser(data.user);
      setRole(data.role);
      success(`Welcome back, ${data.user.name}.`);
      return data.role;
    } catch (err: any) {
      toastError(err.message || 'Invalid credentials.');
      throw err;
    }
  };

  const register = async (name: string, email: string, pass: string, phone?: string) => {
    try {
      const data = await apiRequest<{ token: string; user: User; message: string }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password: pass, phone }),
      });
      setAuthToken(data.token);
      setTokenState(data.token);
      setUser(data.user);
      setRole('customer');
      success(data.message || 'Registration complete.');
    } catch (err: any) {
      toastError(err.message || 'Registration failed.');
      throw err;
    }
  };

  const logout = async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' }).catch(() => {});
    } finally {
      removeAuthToken();
      setTokenState(null);
      setUser(null);
      setRole(null);
      success('You have been signed out.');
    }
  };

  const updateProfile = async (data: Partial<User>) => {
    try {
      const res = await apiRequest<{ user: User; message: string }>('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(data),
      });
      setUser(res.user);
      success(res.message || 'Profile saved.');
    } catch (err: any) {
      toastError(err.message || 'Failed to update profile.');
      throw err;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        token,
        isLoading,
        login,
        register,
        logout,
        updateProfile,
        refreshUser: fetchCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
