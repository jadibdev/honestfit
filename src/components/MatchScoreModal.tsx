
import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MatchScoreModalProps {
    isOpen: boolean;
    onClose: () => void;
    onProceed: () => void;
    analysis: {
        score: number;
        reason: string;
        isMatch: boolean;
        missingCriticalSkills: string[];
    } | null;
}

export function MatchScoreModal({ isOpen, onClose, onProceed, analysis }: MatchScoreModalProps) {
    if (!analysis) return null;

    const isLowScore = analysis.score < 50;
    const isMediumScore = analysis.score >= 50 && analysis.score < 75;
    const isHighScore = analysis.score >= 75;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-xl">
                        {isLowScore && <AlertTriangle className="h-6 w-6 text-red-600" />}
                        {isMediumScore && <AlertTriangle className="h-6 w-6 text-yellow-500" />}
                        {isHighScore && <CheckCircle className="h-6 w-6 text-green-500" />}
                        Match Analysis
                    </DialogTitle>
                    <DialogDescription className="text-base">
                        We analyzed your resume against this job description.
                    </DialogDescription>
                </DialogHeader>

                <div className="flex flex-col items-center justify-center py-6 space-y-6">
                    {/* Score Circle */}
                    <div className={cn(
                        "flex items-center justify-center w-28 h-28 rounded-full border-[6px] text-4xl font-bold shadow-sm",
                        isLowScore && "border-red-100 text-red-600 bg-red-50",
                        isMediumScore && "border-yellow-100 text-yellow-600 bg-yellow-50",
                        isHighScore && "border-green-100 text-green-600 bg-green-50"
                    )}>
                        {analysis.score}%
                    </div>

                    <div className="text-center space-y-3 px-2">
                        <h4 className="text-lg font-semibold text-slate-900">
                            {isLowScore ? "Low Match Detected" : isMediumScore ? "Moderate Match" : "Strong Match"}
                        </h4>
                        <p className="text-slate-600 leading-relaxed">
                            {analysis.reason}
                        </p>
                    </div>

                    {/* Critical Gaps (Only if present) */}
                    {analysis.missingCriticalSkills.length > 0 && (
                        <div className="w-full bg-red-50/50 p-5 rounded-xl border border-red-100 shadow-sm text-left">
                            <p className="text-xs font-bold text-red-800 mb-3 uppercase tracking-wider flex items-center gap-2">
                                <AlertTriangle className="w-3 h-3" />
                                Missing Critical Skills
                            </p>
                            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {analysis.missingCriticalSkills.map((skill, i) => (
                                    <li key={i} className="text-sm text-slate-700 flex items-start gap-2">
                                        <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                                        <span>{skill}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>

                <DialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-between gap-3 sm:gap-0">
                    <Button variant="ghost" onClick={onClose} className="w-full sm:w-auto text-slate-500 hover:text-slate-900">
                        Cancel & Edit
                    </Button>
                    <Button
                        onClick={onProceed}
                        className={cn(
                            "w-full sm:w-auto font-semibold shadow-md",
                            isLowScore ? "bg-red-600 hover:bg-red-700 text-white" : "bg-slate-900"
                        )}
                    >
                        {isLowScore ? "Proceed (Risk of Hallucination)" : "Continue Generation"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
