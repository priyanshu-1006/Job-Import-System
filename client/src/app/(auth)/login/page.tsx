'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Mail, Lock, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { authApi } from '@/lib/api';

const loginSchema = z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(1, 'Password is required'),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const { login } = useAuth();

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<LoginForm>({
        resolver: zodResolver(loginSchema),
    });

    const onSubmit = async (data: LoginForm) => {
        setIsLoading(true);
        setError(null);

        try {
            const response = await authApi.login(data);
            if (response.data.success && response.data.data) {
                const { accessToken, refreshToken, user } = response.data.data;
                login({ accessToken, refreshToken }, user);
            }
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to login. Please check your credentials.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
            {/* Background Effects */}
            <div className="absolute top-[-20%] right-[-10%] w-[600px] h-[600px] bg-primary-500/20 rounded-full blur-[120px]" />
            <div className="absolute bottom-[-20%] left-[-10%] w-[500px] h-[500px] bg-accent-500/20 rounded-full blur-[100px]" />

            <div className="w-full max-w-md p-8 glass-card animate-fadeIn relative z-10">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-white/70 bg-clip-text text-transparent mb-2">
                        Welcome Back
                    </h1>
                    <p className="text-white/60">
                        Sign in to access your dashboard
                    </p>
                </div>

                {error && (
                    <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4 mb-6 flex items-start gap-3 text-red-400 text-sm">
                        <AlertCircle size={18} className="mt-0.5 flex-shrink-0" />
                        <p>{error}</p>
                    </div>
                )}

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-white/80 ml-1">Email Address</label>
                        <div className="relative group">
                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40 group-focus-within:text-primary-400 transition-colors" size={18} />
                            <input
                                {...register('email')}
                                type="email"
                                placeholder="name@example.com"
                                className={`input pl-12 w-full ${errors.email ? 'border-red-500/50 focus:border-red-500' : ''}`}
                            />
                        </div>
                        {errors.email && (
                            <p className="text-xs text-red-400 ml-1">{errors.email.message}</p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between ml-1">
                            <label className="text-sm font-medium text-white/80">Password</label>
                            {/* <Link href="/forgot-password" className="text-xs text-primary-400 hover:text-primary-300">
                                Forgot password?
                            </Link> */}
                        </div>
                        <div className="relative group">
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40 group-focus-within:text-primary-400 transition-colors" size={18} />
                            <input
                                {...register('password')}
                                type="password"
                                placeholder="••••••••"
                                className={`input pl-12 w-full ${errors.password ? 'border-red-500/50 focus:border-red-500' : ''}`}
                            />
                        </div>
                        {errors.password && (
                            <p className="text-xs text-red-400 ml-1">{errors.password.message}</p>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="btn-primary w-full py-3 text-base flex justify-center items-center gap-2"
                    >
                        {isLoading ? (
                            <>
                                <Loader2 size={20} className="animate-spin" />
                                Signing in...
                            </>
                        ) : (
                            'Sign In'
                        )}
                    </button>

                    <p className="text-center text-sm text-white/60">
                        Don't have an account?{' '}
                        <Link href="/register" className="text-primary-400 hover:text-primary-300 transition-colors font-medium">
                            Create account
                        </Link>
                    </p>
                </form>
            </div>
        </div>
    );
}
