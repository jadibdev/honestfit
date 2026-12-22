'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, User, CreditCard, AlertCircle, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { PricingDialog } from '@/components/PricingDialog';
import { APP_CONFIG } from '@/lib/config';
import { ensureClientSession } from '@/lib/dev-auth-client';
import { ApiKeySettings } from '@/components/ApiKeySettings';
import { PrivacySettings } from '@/components/PrivacySettings';
import { getClientBillingMode } from '@/lib/billing-mode';

const BILLING_MODE = getClientBillingMode();
const SELLS_PACKS = BILLING_MODE !== 'byok';
const OWN_KEY_ALLOWED = BILLING_MODE !== 'credits';

export default function SettingsPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState<any>(null);
    const [profile, setProfile] = useState<any>(null);

    // Modal State
    const [showPricing, setShowPricing] = useState(false);

    // Form States
    const [fullName, setFullName] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

    // Billing Loader
    const [isLoadingBilling, setIsLoadingBilling] = useState(false);
    const [bootstrapError, setBootstrapError] = useState<string | null>(null);

    const supabase = createClient();

    useEffect(() => {
        async function loadData() {
            const user = await ensureClientSession(supabase).catch((error: any) => {
                const message = error?.message || 'Failed to create local session.';
                setBootstrapError(message);
                console.error('Local auth bootstrap error:', error);
                return null;
            });

            if (!user) {
                router.push('/login');
                return;
            }
            setUser(user);

            const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single();
            if (data) {
                setProfile(data);
                setFullName(data.full_name || user.user_metadata?.full_name || '');
            }
            setLoading(false);
        }
        loadData();
    }, [router, supabase]);

    const handleUpdateProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        setMessage(null);

        try {
            const { error } = await supabase
                .from('profiles')
                .update({ full_name: fullName })
                .eq('id', user.id);

            if (error) throw error;

            // Also update auth metadata so it sticks in session immediately (optional but good)
            await supabase.auth.updateUser({
                data: { full_name: fullName }
            });

            setMessage({ type: 'success', text: 'Profile updated successfully.' });
        } catch (error: any) {
            setMessage({ type: 'error', text: error.message || 'Failed to update.' });
        } finally {
            setIsSaving(false);
        }
    };

    const handleManageBilling = async () => {
        setIsLoadingBilling(true);
        try {
            const res = await fetch('/api/stripe/portal', { method: 'POST' });
            const data = await res.json();
            if (data.url) {
                window.location.href = data.url;
            } else {
                throw new Error(data.error || 'Failed to load portal');
            }
        } catch (error: any) {
            alert(error.message);
            setIsLoadingBilling(false);
        }
    };

    const handleUpgrade = async (packId: string) => {
        try {
            const res = await fetch('/api/stripe/checkout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ packId })
            });
            const data = await res.json();
            if (data.url) window.location.href = data.url;
            else alert('Failed to start checkout');
        } catch (error) {
            console.error(error);
            alert('Failed to start checkout');
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 p-4 md:p-8 font-sans">
            <div className="max-w-3xl mx-auto space-y-6">

                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
                        <p className="text-slate-500">{SELLS_PACKS ? 'Manage your account and generation balance.' : 'Manage your account and your AI API key.'}</p>
                    </div>
                    <Link href="/dashboard">
                        <Button variant="outline">Back to Dashboard</Button>
                    </Link>
                </div>

                {bootstrapError && (
                    <Card className="border-red-200 bg-red-50">
                        <CardContent className="pt-6 text-sm text-red-700">
                            Local auth bypass error: {bootstrapError}
                        </CardContent>
                    </Card>
                )}

                {OWN_KEY_ALLOWED && <ApiKeySettings />}

                {/* Identity Section */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center">
                            <User className="w-5 h-5 mr-2 text-slate-500" />
                            Personal Information
                        </CardTitle>
                        <CardDescription>Update your public profile details.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleUpdateProfile} className="space-y-4">
                            <div className="flex items-center space-x-4 mb-6">
                                {/* Avatar Display */}
                                <div className="h-16 w-16 rounded-full bg-slate-200 overflow-hidden border-2 border-white shadow-sm flex items-center justify-center">
                                    {(profile?.avatar_url || user?.user_metadata?.picture || user?.user_metadata?.avatar_url) ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                            src={profile?.avatar_url || user?.user_metadata?.picture || user?.user_metadata?.avatar_url}
                                            alt="Avatar"
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <User className="text-slate-400" />
                                    )}
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-slate-700">Profile Picture</p>
                                    <p className="text-xs text-slate-500">Synced from your login provider.</p>
                                </div>
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="email">Email Address</Label>
                                <Input id="email" value={user.email} disabled className="bg-slate-100/50" />
                                <p className="text-xs text-slate-400">Email cannot be changed manually.</p>
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="fullName">Full Name</Label>
                                <Input
                                    id="fullName"
                                    value={fullName}
                                    onChange={(e) => setFullName(e.target.value)}
                                    placeholder="Jane Doe"
                                />
                            </div>

                            {message && (
                                <div className={`p-3 rounded-md text-sm flex items-center ${message.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                                    {message.type === 'success' ? <CheckCircle2 className="w-4 h-4 mr-2" /> : <AlertCircle className="w-4 h-4 mr-2" />}
                                    {message.text}
                                </div>
                            )}

                            <div className="flex justify-end">
                                <Button type="submit" disabled={isSaving}>
                                    {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                                    Save Changes
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>

                <PrivacySettings />

                {/* Billing Section (only where packs are sold) */}
                {SELLS_PACKS && (
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center">
                            <CreditCard className="w-5 h-5 mr-2 text-slate-500" />
                            Billing & Usage
                        </CardTitle>
                        <CardDescription>Track your generation balance and buy more job applications.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="bg-slate-50 p-4 rounded-lg border border-slate-100 flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500 mb-1">Generation Balance</p>
                                <span className="text-xl font-bold text-slate-900">
                                    {(profile?.generations_remaining || 0) + (profile?.credits || 0)} job applications left
                                </span>
                            </div>
                            <div className="text-right">
                                <p className="text-sm text-slate-500 mb-1">Free Plan</p>
                                <p className="text-lg font-bold text-slate-900">
                                    {Math.max(0, APP_CONFIG.LIMITS.FREE_LIMIT - (profile?.generation_count || 0))}/{APP_CONFIG.LIMITS.FREE_LIMIT} left
                                </p>
                            </div>
                        </div>

                        {profile?.stripe_customer_id ? (
                            <div className="flex flex-col space-y-2">
                                <Button
                                    variant="outline"
                                    className="w-full justify-between"
                                    onClick={handleManageBilling}
                                    disabled={isLoadingBilling}
                                >
                                    <span>Manage Billing</span>
                                    {isLoadingBilling ? <Loader2 className="w-4 h-4 animate-spin" /> : <CreditCard className="w-4 h-4 text-slate-400" />}
                                </Button>
                                <p className="text-xs text-slate-400 text-center">
                                    View payment methods and invoices in Stripe.
                                </p>
                            </div>
                        ) : (
                            <div className="text-center p-4 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                                <p className="text-sm text-slate-500">No active billing history found.</p>
                                <Button
                                    onClick={() => setShowPricing(true)}
                                    variant="link"
                                    className="text-primary text-sm font-bold hover:underline mt-1 h-auto p-0"
                                >
                                    Get More Job Applications
                                </Button>
                            </div>
                        )}

                    </CardContent>
                </Card>
                )}

            </div>

            {SELLS_PACKS && (
                <PricingDialog
                    open={showPricing}
                    onOpenChange={setShowPricing}
                    onSelectPack={handleUpgrade}
                />
            )}
        </div>
    );
}
