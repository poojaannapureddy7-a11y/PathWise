import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  createdAt: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  login: (params: {
    email: string;
    password: string;
    rememberMe?: boolean;
  }) => Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }>;
  register: (params: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) => Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }>;
  logout: () => Promise<void>;
  requestPasswordReset: (
    email: string
  ) => Promise<{ ok: true; message: string; verificationCode?: string } | { ok: false; error: string }>;
  confirmPasswordReset: (params: {
    email: string;
    code: string;
    newPassword: string;
  }) => Promise<{ ok: true; message: string } | { ok: false; error: string }>;
  authFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
}

const TOKEN_STORAGE_KEY = 'pathwise_auth_token_v1';

function readStoredToken(): string | null {
  try {
    return (
      window.sessionStorage.getItem(TOKEN_STORAGE_KEY) ||
      window.localStorage.getItem(TOKEN_STORAGE_KEY)
    );
  } catch {
    return null;
  }
}

function saveStoredToken(token: string, rememberMe: boolean): void {
  try {
    window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    if (rememberMe) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    }
  } catch {
    // Ignore storage quota errors
  }
}

function clearStoredToken(): void {
  try {
    window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(() => readStoredToken());
  const [isLoading, setIsLoading] = useState(true);

  const authFetch = useCallback(
    (input: RequestInfo | URL, init: RequestInit = {}) => {
      const headers = new Headers(init.headers || {});
      const activeToken = token || readStoredToken();
      if (activeToken && !headers.has('Authorization')) {
        headers.set('Authorization', `Bearer ${activeToken}`);
      }
      if (!headers.has('Content-Type') && init.body && typeof init.body === 'string') {
        headers.set('Content-Type', 'application/json');
      }
      return fetch(input, {
        ...init,
        headers,
        credentials: 'include',
      });
    },
    [token]
  );

  useEffect(() => {
    let active = true;
    async function verifySession() {
      try {
        const storedToken = readStoredToken();
        const headers: Record<string, string> = {};
        if (storedToken) {
          headers['Authorization'] = `Bearer ${storedToken}`;
        }
        const res = await fetch('/api/auth/me', {
          headers,
          credentials: 'include',
        });
        if (!active) return;
        if (res.ok) {
          const data = await res.json();
          setUser(data.user || null);
        } else {
          setUser(null);
          setToken(null);
          clearStoredToken();
        }
      } catch {
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }
    verifySession();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(
    async (params: { email: string; password: string; rememberMe?: boolean }) => {
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(params),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false as const, error: data.error || 'Login failed. Please try again.' };
        }
        if (data.token) {
          saveStoredToken(data.token, Boolean(params.rememberMe));
          setToken(data.token);
        }
        setUser(data.user);
        return { ok: true as const, user: data.user };
      } catch {
        return {
          ok: false as const,
          error: 'Unable to reach authentication server. Please try again.',
        };
      }
    },
    []
  );

  const register = useCallback(
    async (params: {
      fullName: string;
      email: string;
      password: string;
      confirmPassword: string;
    }) => {
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(params),
        });
        const data = await res.json();
        if (!res.ok) {
          return {
            ok: false as const,
            error: data.error || 'Registration failed. Please check your details.',
          };
        }
        if (data.token) {
          saveStoredToken(data.token, false);
          setToken(data.token);
        }
        setUser(data.user);
        return { ok: true as const, user: data.user };
      } catch {
        return {
          ok: false as const,
          error: 'Unable to reach authentication server. Please try again.',
        };
      }
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await authFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Proceed to clear local session regardless
    } finally {
      clearStoredToken();
      setToken(null);
      setUser(null);
    }
  }, [authFetch]);

  const requestPasswordReset = useCallback(async (email: string) => {
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false as const, error: data.error || 'Could not initiate password reset.' };
      }
      return {
        ok: true as const,
        message: data.message,
        verificationCode: data.verificationCode,
      };
    } catch {
      return { ok: false as const, error: 'Network error while requesting password reset.' };
    }
  }, []);

  const confirmPasswordReset = useCallback(
    async (params: { email: string; code: string; newPassword: string }) => {
      try {
        const res = await fetch('/api/auth/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false as const, error: data.error || 'Password reset failed.' };
        }
        return { ok: true as const, message: data.message };
      } catch {
        return { ok: false as const, error: 'Network error while resetting password.' };
      }
    },
    []
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        register,
        logout,
        requestPasswordReset,
        confirmPasswordReset,
        authFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
