import { SupportWidget } from "@/components/SupportWidget";

// Dashboard pages need a signed-in user, so render them per request.
// Pre-rendering at build time would create a Supabase client before any env exists.
export const dynamic = "force-dynamic";

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="relative min-h-screen">
            {children}
            <SupportWidget />
        </div>
    );
}
