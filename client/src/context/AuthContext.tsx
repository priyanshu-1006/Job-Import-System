'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Cookies from 'js-cookie';
import { authApi, User } from '@/lib/api';

interface AuthContextType {
    user: User | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    login: (tokens: { accessToken: string; refreshToken: string }, user: User) => void;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const router = useRouter();
    const pathname = usePathname();

    // Check for existing session on mount
    useEffect(() => {
        const checkAuth = async () => {
            const token = Cookies.get('accessToken');
            const savedUser = Cookies.get('user');

            if (token && savedUser) {
                try {
                    setUser(JSON.parse(savedUser));
                } catch (e) {
                    console.error('Error parsing user cookie', e);
                    Cookies.remove('user');
                }
            }
            setIsLoading(false);
        };

        checkAuth();
    }, []);

    // Protect routes
    useEffect(() => {
        if (isLoading) return;

        const publicRoutes = ['/login', '/register'];
        const isPublicRoute = publicRoutes.includes(pathname);

        if (!user && !isPublicRoute) {
            router.push('/login');
        } else if (user && isPublicRoute) {
            router.push('/');
        }
    }, [user, isLoading, pathname, router]);

    const login = (tokens: { accessToken: string; refreshToken: string }, user: User) => {
        Cookies.set('accessToken', tokens.accessToken, { expires: 7 }); // 7 days
        Cookies.set('refreshToken', tokens.refreshToken, { expires: 30 }); // 30 days
        Cookies.set('user', JSON.stringify(user), { expires: 7 });
        setUser(user);
        router.push('/');
    };

    const logout = async () => {
        try {
            await authApi.logout();
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            Cookies.remove('accessToken');
            Cookies.remove('refreshToken');
            Cookies.remove('user');
            setUser(null);
            router.push('/login');
        }
    };

    return (
        <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, logout }}>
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
