import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';

export const metadata: Metadata = {
    title: 'Job Importer - Admin Dashboard',
    description: 'Scalable Job Import System with Queue Processing & History Tracking',
    keywords: ['job importer', 'admin dashboard', 'queue', 'redis', 'mongodb'],
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en" className="dark">
            <body className="antialiased min-h-screen bg-neutral-900 text-white selection:bg-primary-500/30">
                <AuthProvider>
                    {children}
                </AuthProvider>
            </body>
        </html>
    );
}
