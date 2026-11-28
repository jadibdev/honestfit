import { FC } from 'react';
import { cn } from '@/lib/utils';
import { GeneratedApplication } from '@/lib/types';
import { CheckCircle2, TrendingUp, Sparkles, ArrowRight, ShieldAlert } from 'lucide-react';
import { DeepAnalysisSection } from '@/components/RoleAlignmentAnalysis';

interface ResultsStackProps {
    application: GeneratedApplication;
    className?: string;
}

export const ResultsStack: FC<ResultsStackProps> = ({ application, className }) => {
    const analysis = application.analysis || {};
    const score = analysis.atsScore || 0;
    const improvements = analysis.improvements || [];
    const phraseChanges = analysis.phrase_changes || [];
    const keywordsAdded = analysis.keywordsMatched?.length || 0;
    const honestyWarnings = analysis.honesty_warnings || [];

    return (
        <div className={cn("flex flex-col gap-4 h-full overflow-hidden", className)}>

            {/* 1. Score & High Level Stats */}
            <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm shrink-0 flex items-center justify-between">
                <div>
                    <h3 className="text-xs font-bold uppercase text-slate-400 mb-1">Match Rate</h3>
                    <div className="flex items-baseline gap-2">
                        <span className="text-4xl font-bold text-emerald-600">{score}%</span>
                        <span className="text-xs text-emerald-600 font-medium flex items-center bg-emerald-50 px-2 py-0.5 rounded-full">
                            <TrendingUp className="w-3 h-3 mr-1" />
                            ATS Alignment
                        </span>
                    </div>
                </div>
                <div className="text-right">
                    <div className="text-xs text-slate-400 font-bold uppercase mb-1">Receipts</div>
                    <div className="text-sm text-slate-600 font-medium mb-1">
                        <span className="text-emerald-600 font-bold">✔</span> Resume converted into machine-readable format
                    </div>
                    <div className="text-sm text-slate-600 font-medium">
                        <span className="text-emerald-600 font-bold">{keywordsAdded}</span> Keywords Added
                    </div>
                    <div className="text-sm text-slate-600 font-medium">
                        <span className="text-emerald-600 font-bold">{phraseChanges.length}</span> Phrases Fixed
                    </div>
                </div>
            </div>

            {/* Scrollable Area for Actions & Analysis */}
            <div className="flex-1 overflow-y-auto pr-1">
                <div className="space-y-4 pb-4 pr-1">
                    {/* Honesty check: claims to verify before sending (from the generator's integrity audit) */}
                    {honestyWarnings.length > 0 && (
                        <div className="bg-amber-50 border border-amber-200 rounded-lg shadow-sm overflow-hidden" data-testid="honesty-warnings">
                            <div className="px-5 py-3 border-b border-amber-200/70 flex items-center gap-2">
                                <ShieldAlert className="w-4 h-4 text-amber-600" />
                                <h3 className="text-xs font-bold uppercase text-amber-800">
                                    Honesty check: review before sending
                                </h3>
                            </div>
                            <ul className="p-5 space-y-3">
                                {honestyWarnings.map((warning, i) => (
                                    <li key={i} className="text-sm text-amber-900 leading-relaxed">
                                        {warning}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {/* 2. Actions Taken List */}
                    <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden flex flex-col">
                        <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/50">
                            <h3 className="text-xs font-bold uppercase text-slate-400 flex items-center">
                                Actions Taken
                            </h3>
                        </div>
                        <div className="p-5 space-y-6">
                            {/* General Improvements */}
                            <div>
                                <ul className="space-y-3">
                                    {improvements.length > 0 ? improvements.map((imp, i) => (
                                        <li key={i} className="text-sm text-slate-700 flex items-start gap-2.5">
                                            <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                                            <span>{imp}</span>
                                        </li>
                                    )) : (
                                        <p className="text-sm text-slate-400 italic">Core optimizations applied.</p>
                                    )}
                                </ul>
                            </div>

                            {/* Phrase Transformations (A few examples) */}
                            {phraseChanges.length > 0 && (
                                <div>
                                    <h4 className="text-xs font-bold uppercase text-slate-400 mb-3 mt-2 flex items-center gap-1">
                                        <Sparkles className="w-3 h-3 text-amber-500" />
                                        Smart Phrase Enhancements
                                    </h4>
                                    <div className="space-y-4">
                                        {phraseChanges.map((change, i) => (
                                            <div key={i} className="bg-slate-50 rounded-lg p-3 border border-slate-100 text-sm">
                                                <div className="text-red-800 line-through decoration-red-300/50 text-xs mb-1 opacity-70">
                                                    &quot;{change.original}&quot;
                                                </div>
                                                <div className="flex items-center gap-2 text-slate-400 text-[10px] my-1">
                                                    <ArrowRight className="w-3 h-3" />
                                                    <span>{change.reason}</span>
                                                </div>
                                                <div className="text-emerald-800 font-medium">
                                                    &quot;{change.new}&quot;
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* 3. Deep Analysis Section */}
                    <div className="pt-2">
                        <div className="mb-2 px-1">
                            <h3 className="text-xs font-bold uppercase text-slate-400">Deep Role Analysis</h3>
                        </div>
                        <DeepAnalysisSection analysis={analysis} />
                    </div>
                </div>
            </div>
        </div>
    );
};
