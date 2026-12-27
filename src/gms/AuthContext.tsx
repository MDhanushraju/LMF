import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useGms } from './GmsContext';
import type { BranchId, UserAccount, UserRole } from './types';

const AUTH_KEY = 'lmf_gms_session_v1';
const SESSION_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours

interface StoredSession {
  user: UserAccount;
  expiresAt: number;
}

interface AuthContextValue {
  user: UserAccount | null;
  sessionExpired: boolean;
  clearSessionExpired: () => void;
  login: (email: string, password: string) => { ok: boolean; error?: string; role?: UserRole };
  signup: (input: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    branchId: BranchId;
  }) => { ok: boolean; error?: string; role?: UserRole };
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const ROLE_HOME: Record<UserRole, string> = {
  owner: '/owner/dashboard',
  admin: '/admin/dashboard',
  trainer: '/trainer/dashboard',
  member: '/member/dashboard',
};

function readInitialSession(): { user: UserAccount | null; expired: boolean } {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (!raw) return { user: null, expired: false };
    const parsed = JSON.parse(raw) as StoredSession | UserAccount;

    if ('user' in parsed && parsed.user && typeof parsed.expiresAt === 'number') {
      if (Date.now() > parsed.expiresAt) {
        localStorage.removeItem(AUTH_KEY);
        return { user: null, expired: true };
      }
      return { user: parsed.user, expired: false };
    }

    // Backwards compatibility with legacy raw UserAccount session format
    if ('id' in parsed && 'email' in parsed && 'role' in parsed) {
      return { user: parsed, expired: false };
    }
  } catch {
    localStorage.removeItem(AUTH_KEY);
  }
  return { user: null, expired: false };
}

function persistSession(account: UserAccount) {
  const payload: StoredSession = {
    user: account,
    expiresAt: Date.now() + SESSION_DURATION_MS,
  };
  localStorage.setItem(AUTH_KEY, JSON.stringify(payload));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { db, registerMemberAccount } = useGms();
  const [initial] = useState(readInitialSession);
  const [user, setUser] = useState<UserAccount | null>(initial.user);
  const [sessionExpired, setSessionExpired] = useState<boolean>(initial.expired);

  const checkSessionValidity = useCallback(() => {
    try {
      const raw = localStorage.getItem(AUTH_KEY);
      if (!raw) {
        if (user) setUser(null);
        return;
      }
      const parsed = JSON.parse(raw) as StoredSession | UserAccount;
      if ('expiresAt' in parsed && typeof parsed.expiresAt === 'number' && Date.now() > parsed.expiresAt) {
        localStorage.removeItem(AUTH_KEY);
        setUser(null);
        setSessionExpired(true);
        return;
      }
      const activeUser = 'user' in parsed ? parsed.user : parsed;
      const stillExists = db.users.some((u) => u.id === activeUser.id && u.email === activeUser.email);
      if (!stillExists) {
        localStorage.removeItem(AUTH_KEY);
        setUser(null);
        setSessionExpired(true);
      }
    } catch {
      localStorage.removeItem(AUTH_KEY);
      setUser(null);
      setSessionExpired(false);
    }
  }, [db.users, user]);

  useEffect(() => {
    checkSessionValidity();
    window.addEventListener('focus', checkSessionValidity);
    return () => window.removeEventListener('focus', checkSessionValidity);
  }, [checkSessionValidity]);

  const clearSessionExpired = useCallback(() => setSessionExpired(false), []);

  const login: AuthContextValue['login'] = (email, password) => {
    const cleanEmail = email.trim().toLowerCase();
    const found = db.users.find(
      (u) => u.email.toLowerCase() === cleanEmail && u.password === password
    );
    if (!found) {
      return { ok: false, error: 'Invalid email or password. Use one of the demo accounts or sign up.' };
    }
    setUser(found);
    setSessionExpired(false);
    persistSession(found);
    return { ok: true, role: found.role };
  };

  const signup: AuthContextValue['signup'] = (input) => {
    const res = registerMemberAccount(input);
    if (!res.ok) return { ok: false, error: res.error };
    setUser(res.user);
    setSessionExpired(false);
    persistSession(res.user);
    return { ok: true, role: res.user.role };
  };

  const logout = () => {
    setUser(null);
    setSessionExpired(false);
    localStorage.removeItem(AUTH_KEY);
  };

  return (
    <AuthContext.Provider value={{ user, sessionExpired, clearSessionExpired, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
