'use client';

import { useEffect, useState } from 'react';
import { isDevAuthBypassEnabledClient } from '@/lib/dev-mode';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { createClient } from '@/lib/supabase/client';
import { LayoutDashboard } from 'lucide-react';

const DEV_BYPASS_USER = isDevAuthBypassEnabledClient()
    ? {
        id: 'local-dev-user',
        email: process.env.NEXT_PUBLIC_DEV_AUTH_BYPASS_EMAIL || 'local-user@honestfit.local',
    }
    : null;

export default function HeaderAuthButtons() {
    const [user, setUser] = useState<any>(DEV_BYPASS_USER);
    const [loading, setLoading] = useState(!DEV_BYPASS_USER);

    useEffect(() => {
        if (DEV_BYPASS_USER) return;

        const supabase = createClient();

        async function checkUser() {
            try {
                const { data: { session } } = await supabase.auth.getSession();
                setUser(session?.user || null);
            } catch (error) {
                console.error('Error checking auth status:', error);
            } finally {
                setLoading(false);
            }
        }

        checkUser();

        // Optional: Listen for auth state changes (though on landing page usually not needed)
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setUser(session?.user || null);
        });

        return () => subscription.unsubscribe();
    }, []);

    if (loading) {
        // Render a placeholder or nothing to avoid layout shift if possible
        // Or render the "Sign In" buttons invisibly to reserve space?
        // Let's render nothing for now, or a skeleton
        return <div className="animate-pulse w-24 h-10 bg-slate-200 rounded-md" />;
    }

    if (user) {
        return (
            <Link href="/dashboard">
                <Button className="font-bold shadow-md shadow-primary/10">
                    <LayoutDashboard className="mr-2 h-4 w-4" />
                    Dashboard
                </Button>
            </Link>
        );
    }

    return (
        <div className="flex items-center space-x-4">
            <Link href="/login" className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">
                Sign In
            </Link>
            <Link href="/login">
                <Button>Get Started</Button>
            </Link>
        </div>
    );
}
