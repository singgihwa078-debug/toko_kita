import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from 'react';
import api, { getErrorMessage, TOKEN_KEY } from '@/lib/api';
import type { User } from '@/types';

interface LoginResult {
    user: User;
    token: string;
}

interface AuthContextValue {
    user: User | null;
    loading: boolean;
    login: (email: string, password: string) => Promise<LoginResult>;
    logout: () => Promise<void>;
    refreshUser: () => Promise<void>;
    setUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUserState] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    const clearSession = useCallback(() => {
        localStorage.removeItem(TOKEN_KEY);
        setUserState(null);
    }, []);

    const refreshUser = useCallback(async () => {
        if (!localStorage.getItem(TOKEN_KEY)) {
            setUserState(null);
            setLoading(false);

            return;
        }

        try {
            const response = await api.get<{ data: User }>('/auth/me');
            setUserState(response.data.data);
        } catch {
            clearSession();
        } finally {
            setLoading(false);
        }
    }, [clearSession]);

    useEffect(() => {
        void refreshUser();

        const handleUnauthorized = () => {
            clearSession();
            setLoading(false);
        };

        window.addEventListener('nexastore:unauthorized', handleUnauthorized);

        return () => {
            window.removeEventListener('nexastore:unauthorized', handleUnauthorized);
        };
    }, [refreshUser, clearSession]);

    const login = useCallback(async (email: string, password: string): Promise<LoginResult> => {
        const response = await api.post<LoginResult>('/login', { email, password });

        localStorage.setItem(TOKEN_KEY, response.data.token);
        setUserState(response.data.user);

        return response.data;
    }, []);

    const logout = useCallback(async () => {
        try {
            await api.post('/auth/logout');
        } catch (error) {
            if (getErrorMessage(error) !== 'Unauthenticated.') {
                // Session is cleared locally even if the token was already revoked.
            }
        } finally {
            clearSession();
        }
    }, [clearSession]);

    const setUser = useCallback((nextUser: User) => {
        setUserState(nextUser);
    }, []);

    const value = useMemo(
        () => ({ user, loading, login, logout, refreshUser, setUser }),
        [user, loading, login, logout, refreshUser, setUser],
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error('useAuth harus dipakai di dalam AuthProvider.');
    }

    return context;
}
