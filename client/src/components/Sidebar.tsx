'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    LayoutDashboard,
    Briefcase,
    History,
    Settings,
    Activity,
    Database,
    Zap,
    LogOut,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';

interface SidebarLink {
    href: string;
    label: string;
    icon: React.ReactNode;
}

const links: SidebarLink[] = [
    { href: '/', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
    { href: '/import-history', label: 'Import History', icon: <History size={20} /> },
    { href: '/jobs', label: 'Jobs', icon: <Briefcase size={20} /> },
    { href: '/queue', label: 'Queue', icon: <Activity size={20} /> },
    { href: '/sources', label: 'Sources', icon: <Database size={20} /> },
];

export default function Sidebar() {
    const pathname = usePathname();

    return (
        <aside className="fixed left-0 top-0 h-screen w-64 bg-slate-900/50 backdrop-blur-xl border-r border-white/10 z-50">
            {/* Logo */}
            <div className="flex items-center gap-3 px-6 py-6 border-b border-white/10">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center shadow-glow">
                    <Zap size={24} className="text-white" />
                </div>
                <div>
                    <h1 className="text-lg font-bold text-white">Job Importer</h1>
                    <p className="text-xs text-white/50">Admin Dashboard</p>
                </div>
            </div>

            {/* Navigation */}
            <nav className="p-4 space-y-2">
                {links.map((link) => {
                    const isActive = pathname === link.href;
                    return (
                        <Link
                            key={link.href}
                            href={link.href}
                            className={cn(
                                'sidebar-link',
                                isActive && 'active'
                            )}
                        >
                            {link.icon}
                            <span>{link.label}</span>
                        </Link>
                    );
                })}
            </nav>

            {/* Footer */}
            <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-white/10">
                <UserProfile />
            </div>
        </aside>
    );
}

function UserProfile() {
    const { user, logout } = useAuth();

    if (!user) return null;

    return (
        <div className="glass rounded-xl p-3">
            <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-primary-400 to-accent-400 flex items-center justify-center text-white font-bold text-sm">
                    {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="overflow-hidden">
                    <p className="text-sm font-medium text-white truncate">{user.name}</p>
                    <p className="text-xs text-white/50 truncate">{user.role}</p>
                </div>
            </div>

            <button
                onClick={logout}
                className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-white/70 hover:text-white transition-colors"
            >
                <LogOut size={14} />
                <span>Sign Out</span>
            </button>
        </div>
    );
}
