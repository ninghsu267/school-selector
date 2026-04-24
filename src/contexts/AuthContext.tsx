import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import {
  getUserByEmail,
  initializeDatabase,
  updateUser,
} from '../../lib/db-new';
import { signToken, verifyToken, verifyPassword } from '../../lib/auth-local';

interface AuthUser {
  id: string;
  email: string;
  role: 'admin' | 'user';
}

interface AuthContextType {
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
  isAdmin: boolean;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const TOKEN_KEY = 'school_selector_token';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Initialize database and check for existing session
    const init = async () => {
      await initializeDatabase();

      const token = localStorage.getItem(TOKEN_KEY);
      if (token) {
        const payload = verifyToken(token);
        if (payload) {
          setUser({
            id: payload.userId,
            email: payload.email,
            role: payload.role,
          });
        } else {
          localStorage.removeItem(TOKEN_KEY);
        }
      }
      setLoading(false);
    };

    init();
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const dbUser = await getUserByEmail(email);

      if (!dbUser || !dbUser.isActive) {
        return false;
      }

      const isValid = await verifyPassword(password, dbUser.passwordHash);
      if (!isValid) {
        return false;
      }

      // Update last login
      await updateUser({
        ...dbUser,
        lastLoginAt: Date.now(),
      });

      // Create token
      const payload = {
        userId: dbUser.id,
        email: dbUser.email,
        role: dbUser.role,
      };
      const token = signToken(payload);

      localStorage.setItem(TOKEN_KEY, token);
      setUser({
        id: dbUser.id,
        email: dbUser.email,
        role: dbUser.role,
      });

      return true;
    } catch (error) {
      console.error('Login error:', error);
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'admin',
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
