"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { flushSync } from "react-dom";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import ResumeUploader from "@/components/ResumeUploader";
import JobDescriptionInput from "@/components/JobDescriptionInput";
import { ResumePdf } from "@/components/pdf/ResumePdf";
import { CoverLetterPdf } from "@/components/pdf/CoverLetterPdf";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Logo from "@/components/Logo";
import {
  Loader2,
  LogOut,
  CheckCircle2,
  LayoutDashboard,
  Crown,
  Sparkles,
  Settings,
  Menu,
  X,
} from "lucide-react";
import { ResumeRenderer } from "@/components/resume-templates/ResumeRenderer";
import { CoverLetterRenderer } from "@/components/cover-letter-templates/CoverLetterRenderer";
import { ResumeContent, CoverLetterData } from "@/lib/types";
import { Palette } from "lucide-react";
import { RESUME_TEMPLATES, COVER_LETTER_TEMPLATES } from "@/lib/templates";
import { PricingDialog } from "./PricingDialog";
import { ApiKeySettings } from "@/components/ApiKeySettings";
import { RoleAlignmentAnalysis } from "@/components/RoleAlignmentAnalysis";
import { MatchScoreModal } from "@/components/MatchScoreModal";
import { APP_CONFIG } from "@/lib/config";
import { ensureClientSession } from "@/lib/dev-auth-client";
import { isDevAuthBypassEnabledClient } from "@/lib/dev-mode";
import { getClientBillingMode } from "@/lib/billing-mode";
import { privacyRequestHeaders, stashUnsavedResult } from "@/lib/privacy";

const BILLING_MODE = getClientBillingMode();
const SELLS_PACKS = BILLING_MODE !== "byok";
const OWN_KEY_ALLOWED = BILLING_MODE !== "credits";
import {
  AI_SETTINGS_CHANGED_EVENT,
  aiRequestHeaders,
  hasAiKey,
} from "@/lib/ai/client-settings";

const PdfDownloadButton = dynamic(() => import("./DownloadPdfBtn"), {
  ssr: false,
  loading: () => (
    <Button disabled variant="outline">
      Loading PDF...
    </Button>
  ),
});

interface Application {
  id: string;
  job_title: string;
  company_name: string;
  created_at: string;
  resume_content: string;
  cover_letter_content: string;
  analysis_data: any;
  original_resume_text?: string | null;
}

export default function DashboardClient() {
  const router = useRouter();
  const [resume, setResume] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [applications, setApplications] = useState<Application[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [generationCount, setGenerationCount] = useState(0);
  const [showPricing, setShowPricing] = useState(false);
  const [pricingReason, setPricingReason] = useState<string | null>(null);
  const [generationsRemaining, setGenerationsRemaining] = useState(0);
  const [persistedResumeText, setPersistedResumeText] = useState<string | null>(
    null
  );
  const isVerifyingRef = useRef(false);
  const supabase = createClient();
  const searchParams = useSearchParams();
  const [isVerifyingPayment, setIsVerifyingPayment] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const devAuthBypassEnabled = isDevAuthBypassEnabledClient();
  const [authBootstrapError, setAuthBootstrapError] = useState<string | null>(null);
  const [showKeyForm, setShowKeyForm] = useState(false);
  const [usesOwnKey, setUsesOwnKey] = useState(false);

  useEffect(() => {
    // Stays open after saving, so the "Key works" message is seen.
    const refresh = () => {
      setUsesOwnKey(OWN_KEY_ALLOWED && hasAiKey());
      // Where packs are sold, the key is a choice the user makes in the pricing dialog.
      if (!SELLS_PACKS && !hasAiKey()) setShowKeyForm(true);
    };
    refresh();
    window.addEventListener(AI_SETTINGS_CHANGED_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(AI_SETTINGS_CHANGED_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  // Asks for the key on this page: leaving it would drop the pasted job description.
  const focusKeyForm = () => {
    flushSync(() => setShowKeyForm(true));
    document.getElementById("api-key")?.scrollIntoView({ block: "start" });
    document.getElementById("ai-key")?.focus({ preventScroll: true });
  };

  const openPricing = (reason: string | null = null) => {
    setPricingReason(reason);
    setShowPricing(true);
  };

  /** Opens the pricing dialog when the server refused for lack of free runs or balance. */
  const handledAsPaywall = (status: number, body: { error?: string; code?: string } | null) => {
    const refused = status === 403 || body?.code === "free_daily_cap";
    if (!SELLS_PACKS || !refused) return false;
    openPricing(body?.error ?? null);
    return true;
  };

  const ensureSession = useCallback(async () => {
    try {
      return await ensureClientSession(supabase);
    } catch (error: any) {
      const message =
        error?.message || "Failed to create local development session.";
      setAuthBootstrapError(message);
      console.error("Local auth bootstrap error:", error);
      return null;
    }
  }, [supabase]);

  const fetchProfile = useCallback(async () => {
    const user = await ensureSession();
    if (user) {
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();
      if (data) {
        setGenerationCount(data.generation_count || 0);
        setGenerationsRemaining(
          (data.generations_remaining || 0) + (data.credits || 0)
        );
      }
    } else {
      setGenerationCount(0);
      setGenerationsRemaining(0);
    }
  }, [ensureSession, supabase]);

  const fetchHistory = useCallback(async () => {
    try {
      const user = await ensureSession();
      if (!user) {
        setApplications([]);
        return;
      }

      const { data, error } = await supabase
        .from("applications")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      const history = (data || []) as Application[];
      setApplications(history);
      const latestResumeText =
        history.find(
          (app) =>
            typeof app.original_resume_text === "string" &&
            app.original_resume_text.trim().length > 0
        )?.original_resume_text ?? null;
      setPersistedResumeText(latestResumeText);
    } catch (error) {
      console.error("Error fetching history:", error);
    } finally {
      setIsLoadingHistory(false);
    }
  }, [ensureSession, supabase]);

  useEffect(() => {
    // Initial load. Both functions only set state after awaiting the session,
    // so this doesn't cause a synchronous cascading render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void Promise.all([fetchHistory(), fetchProfile()]);
  }, [fetchHistory, fetchProfile]);

  // Payment Verification Polling
  useEffect(() => {
    const checkPayment = async () => {
      const success = searchParams.get("success");
      const purchasedPack = searchParams.get("pack");
      const sessionId = searchParams.get("session_id");

      // Use ref to prevent dependency loop/premature cleanup
      if (success && !isVerifyingRef.current && !paymentSuccess) {
        isVerifyingRef.current = true;
        setIsVerifyingPayment(true);

        let attempts = 0;
        const baselineBalance = generationsRemaining;

        if (sessionId) {
          try {
            await fetch("/api/stripe/verify-session", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ sessionId }),
            });
          } catch (error) {
            console.error("Session verification failed:", error);
          }
        }

        const poll = setInterval(async () => {
          attempts++;
          const user = await ensureSession();
          if (!user) return;

          const { data: profile } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", user.id)
            .single();

            if (profile) {
              let isUpdated = false;
              if (purchasedPack) {
                const latestBalance =
                  (profile.generations_remaining || 0) + (profile.credits || 0);
                setGenerationsRemaining(latestBalance);
                if (latestBalance > baselineBalance) isUpdated = true;
              }

              if (isUpdated || attempts >= 5) {
                clearInterval(poll);
                setIsVerifyingPayment(false);
              setPaymentSuccess(true);
              fetchProfile();
              router.replace("/dashboard");
              setTimeout(() => setPaymentSuccess(false), 5000);
            }
          }
        }, 2000);

        return () => clearInterval(poll);
      }
    };

    checkPayment();
  }, [
    searchParams,
    supabase,
    ensureSession,
    router,
    fetchProfile,
    paymentSuccess,
    generationsRemaining,
  ]);


  const handleUpgrade = async (packId: string) => {
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packId }),
      });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
      else alert("Failed to start checkout");
    } catch (error) {
      console.error(error);
      alert("Failed to start checkout");
    }
  };

  const [showMatchModal, setShowMatchModal] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [matchAnalysis, setMatchAnalysis] = useState<any>(null);
  const [isCheckingMatch, setIsCheckingMatch] = useState(false);

  // ... existing hooks ...

  const executeGeneration = async () => {
    setIsGenerating(true);

    setShowMatchModal(false); // Close modal if open

    try {
      const sessionUser = await ensureSession();
      if (!sessionUser) {
        throw new Error("Unable to authenticate local session.");
      }

      const fallbackResumeText = persistedResumeText?.trim() || "";
      if (!resume && !fallbackResumeText) {
        throw new Error("Upload a resume once before generating.");
      }

      const formData = new FormData();
      if (resume) {
        formData.append("resume", resume);
      } else {
        formData.append("resumeText", fallbackResumeText);
      }
      formData.append("jobDescription", jobDescription);

      const response = await fetch("/api/create", {
        method: "POST",
        headers: { ...aiRequestHeaders(), ...privacyRequestHeaders() },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        if (handledAsPaywall(response.status, data)) return;
        if (response.status === 401 && !hasAiKey()) {
          focusKeyForm();
          return;
        }
        throw new Error(data.error || "Failed to generate");
      }

      if (data.id) {
        router.push(`/dashboard/applications/${data.id}`);
      } else if (data.saved === false) {
        // History is off: the result exists only in this tab.
        stashUnsavedResult(data);
        router.push("/dashboard/result");
      } else {
        fetchHistory();
        fetchProfile();
      }
    } catch (error: any) {
      console.error(error);
      alert(error.message || "Failed to generate documents.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateClick = async () => {
    if (!jobDescription || (!resume && !persistedResumeText)) return;
    const sessionUser = await ensureSession();
    if (!sessionUser) {
      alert("Unable to authenticate local session. Reload and try again.");
      return;
    }

    // Access Check
    if (OWN_KEY_ALLOWED && hasAiKey()) {
      // Runs on the user's key: nothing to check.
    } else if (SELLS_PACKS) {
      const hasAccess =
        generationsRemaining > 0 ||
        generationCount < APP_CONFIG.LIMITS.FREE_LIMIT;
      if (!hasAccess) {
        openPricing();
        return;
      }
    } else {
      focusKeyForm();
      return;
    }

    // 1. Pre-flight Match Check
    setIsCheckingMatch(true);
    try {
      const formData = new FormData();
      // If 'resume' is a File object
      if (resume) {
        formData.append("resume", resume);
      } else if (persistedResumeText) {
        formData.append("resumeText", persistedResumeText);
      }
      formData.append("jobDescription", jobDescription);

      const res = await fetch("/api/analyze-match", {
        method: "POST",
        headers: aiRequestHeaders(),
        body: formData,
      });

      if (!res.ok) {
        if (res.status === 401 && !hasAiKey()) {
          focusKeyForm();
          return;
        }
        const body = await res.json().catch(() => null);
        if (handledAsPaywall(res.status, body)) return;
        throw new Error(body?.error || `Request failed (${res.status})`);
      }

      const analysis = await res.json();
      setMatchAnalysis(analysis);

      // If "Critical Mismatch" (<40%), show warning.
      if (analysis.score < 40) {
        setShowMatchModal(true);
        return;
      }
    } catch (e) {
      console.error("Match check failed:", e);
      // Fallback since 'sonner'/toast is not installed
      alert(
        "Match Analysis Error: " +
          (e instanceof Error ? e.message : "Unknown error"),
      );

      // CRITICAL: Stop here. Do not proceed to generation if check fails.
      setIsCheckingMatch(false);
      return;
    } finally {
      setIsCheckingMatch(false);
    }

    // If no critical mismatch, proceed
    executeGeneration();
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    if (devAuthBypassEnabled) {
      setAuthBootstrapError(null);
      await fetchHistory();
      await fetchProfile();
      return;
    }
    router.push("/login");
  };

  return (
    <div className="flex min-h-screen bg-slate-50 font-sans">
      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-30 bg-slate-900 border-b border-slate-800 px-4 h-16 flex items-center justify-between">
        <Logo className="text-white scale-75 origin-left" />
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="text-slate-300 hover:text-white"
        >
          {isMobileMenuOpen ? (
            <X className="h-6 w-6" />
          ) : (
            <Menu className="h-6 w-6" />
          )}
        </Button>
      </div>

      {/* Sidebar (Executive Navy) */}
      <aside
        className={`w-72 bg-slate-900 border-r border-slate-800 flex flex-col fixed inset-y-0 z-40 text-slate-300 transition-transform duration-300 ease-in-out lg:translate-x-0 ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="p-6 border-b border-slate-800 flex items-center justify-between">
          <Logo className="text-white" />
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsMobileMenuOpen(false)}
            className="lg:hidden text-slate-400 hover:text-white"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4 px-2">
            Menu
          </div>
          <Link href="/dashboard" passHref>
            <Button
              variant="ghost"
              className="w-full justify-start text-slate-300 hover:text-white hover:bg-slate-800 mb-1"
              onClick={() => {
                window.scrollTo({ top: 0, behavior: "smooth" });
                setIsMobileMenuOpen(false);
              }}
            >
              <LayoutDashboard className="mr-2 h-4 w-4" />
              New Application
            </Button>
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto px-4 pb-4">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4 px-2 mt-4">
            History
          </div>
          {isLoadingHistory ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-slate-600" />
            </div>
          ) : applications.length === 0 ? (
            <p className="text-slate-500 text-sm italic text-center py-4">
              No applications yet.
            </p>
          ) : (
            <div className="space-y-1">
              {applications.map((app) => (
                <Link
                  key={app.id}
                  href={`/dashboard/applications/${app.id}`}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="w-full text-left px-3 py-2 rounded-md hover:bg-slate-800 transition-colors group flex flex-col"
                >
                  <span className="text-sm font-medium text-slate-300 group-hover:text-white truncate w-full block">
                    {app.job_title || "Untitled Application"}
                  </span>
                  <span className="text-xs text-slate-500 truncate w-full block">
                    {app.company_name || "Unknown Company"}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-slate-800 bg-slate-900">
          {SELLS_PACKS && (
          <div className="mb-4">
            <Card className="bg-slate-800 border-slate-700">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-slate-400">
                    Generation Balance
                  </span>
                  <span className="text-xs font-bold text-white">
                    {generationsRemaining} left
                  </span>
                </div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-medium text-slate-500">
                    Free Plan
                  </span>
                  <span className="text-xs font-bold text-white">
                    {Math.max(
                      0,
                      APP_CONFIG.LIMITS.FREE_LIMIT - generationCount,
                    )}
                    /{APP_CONFIG.LIMITS.FREE_LIMIT}
                  </span>
                </div>
                {usesOwnKey && (
                  <p className="mb-3 text-xs text-slate-300">
                    Using your own API key, so this balance isn&apos;t touched.
                  </p>
                )}
                <Button
                  onClick={() => {
                    openPricing();
                    setIsMobileMenuOpen(false);
                  }}
                  size="sm"
                  className="w-full bg-emerald-600 hover:bg-emerald-700 border-0 text-white font-bold h-8 text-xs"
                >
                  Get More Job Applications
                </Button>
              </CardContent>
            </Card>
          </div>
          )}

          <Link
            href="/dashboard/settings"
            className="w-full"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <Button
              variant="ghost"
              className="w-full justify-start text-slate-400 hover:text-white hover:bg-slate-800 mb-1"
            >
              <Settings className="mr-2 h-4 w-4" />
              Settings
            </Button>
          </Link>

          <Button
            variant="ghost"
            onClick={async () => {
              await handleSignOut();
              setIsMobileMenuOpen(false);
            }}
            className="w-full justify-start text-slate-400 hover:text-red-400 hover:bg-slate-800"
          >
            <LogOut className="mr-2 h-4 w-4" />
            Sign out
          </Button>
        </div>
      </aside>

      {/* Overlay for mobile */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden backdrop-blur-sm"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Main Content */}
      <main className="flex-1 lg:pl-72 w-full pt-16 lg:pt-0">
        <div className="max-w-5xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
          {/* Page Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
            <div>
              <h1 className="text-3xl font-heading font-bold text-slate-900">
                New Application
              </h1>
              <p className="text-slate-500 mt-1">
                Generate a tailored resume and cover letter.
              </p>
            </div>

            {/* Mobile Header elements if needed */}
          </div>

          <div className="grid gap-8">
            {showKeyForm && <ApiKeySettings />}

            {authBootstrapError && (
              <Card className="border-red-200 bg-red-50">
                <CardContent className="pt-6 text-sm text-red-700">
                  Local auth bypass error: {authBootstrapError}
                </CardContent>
              </Card>
            )}

            {/* Input Section */}
            <Card className="shadow-sm border-slate-200">
              <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-4">
                <div className="flex items-center space-x-2">
                  <div className="h-8 w-8 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center font-bold text-sm">
                    1
                  </div>
                  <CardTitle className="text-lg">Upload Resume</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                <ResumeUploader onFileSelect={setResume} />
                {!resume && persistedResumeText && (
                  <p className="mt-3 text-sm text-slate-500">
                    Using your latest uploaded resume automatically. Upload a
                    new file anytime to replace it.
                  </p>
                )}
              </CardContent>
            </Card>

            <Card className="shadow-sm border-slate-200">
              <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-4">
                <div className="flex items-center space-x-2">
                  <div className="h-8 w-8 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center font-bold text-sm">
                    2
                  </div>
                  <CardTitle className="text-lg">Job Description</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                <JobDescriptionInput
                  value={jobDescription}
                  onChange={setJobDescription}
                />
              </CardContent>
            </Card>

            <div className="flex justify-center md:justify-end">
              <Button
                size="lg"
                onClick={handleGenerateClick}
                disabled={
                  (!resume && !persistedResumeText) ||
                  !jobDescription ||
                  isGenerating ||
                  isCheckingMatch
                }
                className="h-12 px-8 text-base shadow-xl shadow-primary/20"
              >
                {isCheckingMatch ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Checking match...
                  </>
                ) : isGenerating ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-5 w-5" />
                    Generate Documents
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </main>
      {SELLS_PACKS && (
        <PricingDialog
          open={showPricing}
          onOpenChange={setShowPricing}
          onSelectPack={handleUpgrade}
          reason={pricingReason}
          onUseOwnKey={OWN_KEY_ALLOWED && !usesOwnKey ? focusKeyForm : undefined}
        />
      )}

      <MatchScoreModal
        isOpen={showMatchModal}
        onClose={() => setShowMatchModal(false)}
        onProceed={executeGeneration}
        analysis={matchAnalysis}
      />

      {/* Payment Verification Overlay */}
      {(isVerifyingPayment || paymentSuccess) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in">
          <Card className="w-full max-w-md bg-white border-none shadow-2xl">
            <CardContent className="flex flex-col items-center p-8 text-center">
              {isVerifyingPayment ? (
                <>
                  <Loader2 className="h-12 w-12 text-blue-500 animate-spin mb-4" />
                  <h3 className="text-xl font-bold text-slate-900 mb-2">
                    Verifying Purchase...
                  </h3>
                  <p className="text-slate-500">
                    Please wait while we confirm your payment with Stripe.
                  </p>
                </>
              ) : (
                <>
                  <div className="h-12 w-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-4">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2">
                    Payment Successful!
                  </h3>
                  <p className="text-slate-500 mb-6">
                    Your generation balance has been updated. You can continue
                    creating tailored job applications.
                  </p>
                  <Button
                    onClick={() => setPaymentSuccess(false)}
                    className="w-full bg-slate-900 text-white hover:bg-slate-800"
                  >
                    Continue to Dashboard
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
