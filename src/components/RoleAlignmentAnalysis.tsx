import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Zap, Lock, AlertTriangle, ArrowRight, Activity } from "lucide-react";
import { GeneratedApplication } from "@/lib/types";

interface RoleAlignmentAnalysisProps {
    analysis: GeneratedApplication['analysis'];
    isPro: boolean;
    onUpgrade: () => void;
}

export function RoleAlignmentAnalysis({ analysis, isPro, onUpgrade }: RoleAlignmentAnalysisProps) {
    if (!analysis) return null;

    return (
        <div className="grid gap-6">
            {/* 1. HERO SCORE & BASIC KEYWORDS */}
            <Card className="bg-white border-slate-200 shadow-sm overflow-hidden">
                <CardContent className="p-6">
                    <div className="flex flex-col md:flex-row gap-8 items-center">
                        {/* Score Circle */}
                        <div className="relative flex-shrink-0">
                            <div className="w-32 h-32 rounded-full border-0 flex items-center justify-center relative">
                                <svg className="w-full h-full absolute inset-0 transform -rotate-90" viewBox="0 0 128 128">
                                    {/* Track Circle */}
                                    <circle
                                        cx="64"
                                        cy="64"
                                        r="56"
                                        fill="transparent"
                                        stroke="#e2e8f0" // slate-200 (Darker for visibility)
                                        strokeWidth="8"
                                    />
                                    {/* Progress Circle */}
                                    <circle
                                        cx="64"
                                        cy="64"
                                        r="56"
                                        fill="transparent"
                                        stroke={analysis.atsScore >= 90 ? "#10b981" : "#f59e0b"}
                                        strokeWidth="8"
                                        strokeLinecap="round"
                                        strokeDasharray={351}
                                        strokeDashoffset={351 - (351 * analysis.atsScore) / 100}
                                        className="transition-all duration-1000 ease-out"
                                    />
                                </svg>
                                <div className="text-center">
                                    <span className="text-3xl font-bold text-slate-900">{analysis.atsScore}%</span>
                                    <p className="text-xs text-slate-500 font-medium uppercase mt-1">Match Rate</p>
                                </div>
                            </div>
                        </div>

                        {/* Basic Keywords (The Hook) */}
                        <div className="flex-1 space-y-4 w-full">
                            <div>
                                <h3 className="font-bold text-slate-900 flex items-center">
                                    <Zap className="w-4 h-4 text-amber-500 mr-2" />
                                    Keyword Alignment
                                </h3>
                                {/* FREE PIVOT: Removed "Basic View" label */}
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {/* FREE PIVOT: Show all keywords */}
                                {analysis.keywordsMatched.map((keyword, i) => (
                                    <span key={i} className="px-2.5 py-1 bg-slate-100 text-slate-700 text-xs font-medium rounded-md border border-slate-200">
                                        {keyword}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* 4. ADVANCED ANALYSIS (Unlocked for Everyone) */}
            <DeepAnalysisSection analysis={analysis} />
        </div >
    );
}

export function DeepAnalysisSection({ analysis }: { analysis: GeneratedApplication['analysis'] }) {
    return (
        <div className="grid grid-cols-1 gap-4 relative">
            {/* Left Col: Mapped Skills (Proof) */}
            <Card className="bg-emerald-50/50 border-emerald-100 shadow-sm">
                <CardHeader className="pb-2">
                    <div className="flex items-center space-x-2 text-emerald-800 mb-1">
                        <Activity className="h-4 w-4" />
                        <h3 className="font-bold uppercase tracking-wide text-xs">Skill Mapping</h3>
                    </div>
                    <CardTitle className="text-lg text-emerald-950">Where You Matched</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-wrap gap-2">
                        {analysis.mapped_skills && analysis.mapped_skills.length > 0 ? (
                            analysis.mapped_skills.map((item, i) => (
                                <span key={i} className="px-2 py-1 bg-white border border-emerald-100 text-emerald-700 text-xs rounded-md" title={`Found in: ${item.location_in_resume}`}>
                                    {item.skill}
                                </span>
                            ))
                        ) : (
                            <span className="text-xs text-slate-400 italic">No specific skill mapping data available.</span>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Right Col: Gap Analysis */}
            <Card className="bg-amber-50/50 border-amber-100 shadow-sm">
                <CardHeader className="pb-2">
                    <div className="flex items-center space-x-2 text-amber-800 mb-1">
                        <AlertTriangle className="h-4 w-4" />
                        <h3 className="font-bold uppercase tracking-wide text-xs">Gap Analysis</h3>
                    </div>
                    <CardTitle className="text-lg text-amber-950">Missing & Inferred</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    {analysis.gap_analysis ? (
                        <>
                            <div>
                                <h4 className="text-xs font-bold text-red-500 uppercase mb-2">Missing Skills</h4>
                                <div className="flex flex-wrap gap-2">
                                    {analysis.gap_analysis.missing_from_resume.map((skill, i) => (
                                        <span key={i} className="px-2 py-1 bg-white border border-red-100 text-red-600 text-xs rounded-md">
                                            {skill}
                                        </span>
                                    ))}
                                    {analysis.gap_analysis.missing_from_resume.length === 0 && (
                                        <span className="text-xs text-amber-600 italic">No major gaps found!</span>
                                    )}
                                </div>
                            </div>
                            {analysis.gap_analysis.inferred_from_context.length > 0 && (
                                <div>
                                    <h4 className="text-xs font-bold text-blue-500 uppercase mb-2">Inferred (Not Explicit)</h4>
                                    <div className="flex flex-wrap gap-2">
                                        {analysis.gap_analysis.inferred_from_context.map((skill, i) => (
                                            <span key={i} className="px-2 py-1 bg-white border border-blue-100 text-blue-600 text-xs rounded-md" title="We found this skill implied in your experience">
                                                {skill}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="text-sm text-amber-600/60 italic p-4">
                            Gap analysis available for new generations.
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
