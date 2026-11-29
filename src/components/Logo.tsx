import React, { useId } from 'react';
import { cn } from "@/lib/utils";

export default function Logo({ className }: { className?: string }) {
    // Each instance needs its own gradient id. With a shared id, every icon uses the
    // first gradient in the page, and if that copy is hidden (the dashboard's mobile
    // header on desktop) the icon draws nothing.
    const gradientId = `logo-key-gradient-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
    return (
        <div className={cn("flex items-center gap-3 text-slate-900 transition-all", className)}>
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-slate-50 border border-slate-100 shadow-sm overflow-hidden flex-shrink-0">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <defs>
                        <linearGradient id={gradientId} x1="4" y1="2" x2="20" y2="22" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#10B981" /> {/* Emerald-500 */}
                            <stop offset="100%" stopColor="#059669" /> {/* Emerald-600 */}
                        </linearGradient>
                    </defs>
                    {/* Document Top */}
                    <path
                        d="M14.5 2H6C4.89543 2 4 2.89543 4 4V14H20V7.5L14.5 2Z"
                        stroke={`url(#${gradientId})`}
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                    {/* Key Bottom (Transforming from document) */}
                    <path
                        d="M12 14V22"
                        stroke={`url(#${gradientId})`}
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                    {/* Key Teeth */}
                    <path
                        d="M12 18H14.5M12 20H13.5"
                        stroke={`url(#${gradientId})`}
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                    {/* Lines of text (Teeth echo) */}
                    <path
                        d="M8 8H16M8 12H16"
                        stroke={`url(#${gradientId})`}
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        opacity="0.5"
                    />
                </svg>
            </div>
            <span className="text-2xl font-heading font-bold tracking-tight">
                Honest<span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 to-emerald-700">fit</span>
            </span>
        </div>
    );
}
