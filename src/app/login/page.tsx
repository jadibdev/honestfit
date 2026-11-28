'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { isDevAuthBypassEnabledClient } from '@/lib/dev-mode';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import Logo from '@/components/Logo';
import GoogleSignInButton from '@/components/GoogleSignInButton';
import LinkedInSignInButton from '@/components/LinkedInSignInButton';
import { Loader2, Mail, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

// Email magic-link login is opt-in. The hosted demo uses Google + LinkedIn only
// (no SMTP needed); self-hosters can turn it on with NEXT_PUBLIC_ENABLE_EMAIL_LOGIN=true.
const EMAIL_LOGIN_ENABLED = process.env.NEXT_PUBLIC_ENABLE_EMAIL_LOGIN === 'true';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const devBypassEnabled = isDevAuthBypassEnabledClient();

  useEffect(() => {
    if (devBypassEnabled) {
      router.replace('/dashboard');
    }
  }, [devBypassEnabled, router]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!EMAIL_LOGIN_ENABLED || !email) return;

    setStatus('sending');
    setErrorMessage(null);

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        setStatus('error');
        setErrorMessage(error.message);
        return;
      }

      setStatus('sent');
    } catch (err) {
      console.error(err);
      setStatus('error');
      setErrorMessage('Something went wrong. Please try again.');
    }
  };

  const isSending = status === 'sending';

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-12 relative overflow-hidden">
      {/* Ambient Backgorund */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-2/3 h-2/3 bg-primary/5 rounded-full blur-[100px] transform translate-x-1/2 -translate-y-1/2"></div>
        <div className="absolute bottom-0 left-0 w-2/3 h-2/3 bg-blue-100/50 rounded-full blur-[100px] transform -translate-x-1/2 translate-y-1/2"></div>
      </div>

      <div className="w-full max-w-md relative z-10">
        <div className="flex justify-center mb-8">
          <Link href="/">
            <Logo className="scale-110" />
          </Link>
        </div>

        <Card className="border-slate-200 shadow-xl shadow-slate-200/50">
          <CardHeader className="space-y-1 text-center">
            <CardTitle className="text-2xl font-heading font-bold text-slate-900">Sign in to your account</CardTitle>
            <CardDescription className="text-base text-slate-500">
              {EMAIL_LOGIN_ENABLED
                ? 'Continue with Google, LinkedIn or a magic link'
                : 'Continue with Google or LinkedIn'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {status === 'sent' ? (
              <div className="flex flex-col items-center justify-center text-center p-6 bg-emerald-50 rounded-lg border border-emerald-100 animate-in fade-in duration-300">
                <div className="h-12 w-12 bg-emerald-100 rounded-full flex items-center justify-center mb-4 text-emerald-600">
                  <Mail className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold text-emerald-900 mb-2">Check your email</h3>
                <p className="text-emerald-700 text-sm">We&apos;ve sent a login link to <strong>{email}</strong>.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <GoogleSignInButton />
                <LinkedInSignInButton />

                {EMAIL_LOGIN_ENABLED && (
                <>
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-slate-200" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white px-2 text-slate-500">Or continue with email</span>
                  </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-slate-700">Email address</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="name@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-12 text-base"
                      required
                      disabled={isSending}
                    />
                  </div>

                  {errorMessage && (
                    <div className="p-3 bg-red-50 text-red-600 text-sm rounded-md border border-red-100 flex items-center">
                      <span className="mr-2">⚠️</span> {errorMessage}
                    </div>
                  )}

                  <Button
                    type="submit"
                    className="w-full h-12 text-base font-bold shadow-lg shadow-primary/20"
                    disabled={isSending}
                  >
                    {isSending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Sending Link...
                      </>
                    ) : (
                      'Sign in with Email'
                    )}
                  </Button>
                </form>
                </>
                )}
              </div>
            )}
          </CardContent>
          <CardFooter className="flex justify-center border-t border-slate-100 p-6 bg-slate-50/50 rounded-b-lg">
            <Link href="/" className="text-sm font-medium text-slate-500 hover:text-slate-900 flex items-center transition-colors">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Home
            </Link>
          </CardFooter>
        </Card>
      </div>
    </main>
  );
}
