import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Check, Sparkles, Zap, Crown } from "lucide-react";
import { useState } from "react";
import { APP_CONFIG } from '@/lib/config';

interface PricingDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSelectPack: (packId: string) => Promise<void>;
    currentPack?: string;
}

export function PricingDialog({ open, onOpenChange, onSelectPack, currentPack }: PricingDialogProps) {
    const [loadingPack, setLoadingPack] = useState<string | null>(null);

    const handleSelect = async (packId: string) => {
        setLoadingPack(packId);
        await onSelectPack(packId);
        setLoadingPack(null);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-4xl bg-slate-50 p-0 overflow-hidden border-0 shadow-2xl">
                <DialogTitle className="sr-only">Choose your generation pack</DialogTitle>
                <div className="grid md:grid-cols-3 gap-4 p-6 overflow-x-auto min-w-[800px]">
                    <div className="p-6 bg-white border border-blue-100 flex flex-col relative overflow-hidden group rounded-xl">
                        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                            <Zap className="w-24 h-24 text-blue-600" />
                        </div>
                        <div className="mb-6 relative z-10">
                            <h3 className="text-xl font-bold text-blue-600 mb-2">$5 Pack</h3>
                            <div className="flex items-baseline gap-1">
                                <span className="text-3xl font-extrabold text-slate-900">$5</span>
                                <span className="text-slate-500 font-medium text-sm">One-time purchase</span>
                            </div>
                            <p className="text-slate-600 mt-2 text-sm leading-relaxed">
                                Great for targeted applications.
                            </p>
                        </div>

                        <ul className="space-y-3 mb-8 flex-1 relative z-10">
                            <li className="flex items-center text-sm text-slate-700">
                                <Check className="w-4 h-4 text-blue-500 mr-2 shrink-0" />
                                <span>Up to {APP_CONFIG.PACKS.pack_50.generations} tailored job applications</span>
                            </li>
                            <li className="flex items-center text-sm text-slate-700">
                                <Check className="w-4 h-4 text-blue-500 mr-2 shrink-0" />
                                <span>Includes resumes + cover letters</span>
                            </li>
                            <li className="flex items-center text-sm text-slate-700">
                                <Check className="w-4 h-4 text-blue-500 mr-2 shrink-0" />
                                <span>Multiple templates</span>
                            </li>
                            <li className="flex items-center text-sm text-slate-700">
                                <Check className="w-4 h-4 text-blue-500 mr-2 shrink-0" />
                                <span>Optimization insights</span>
                            </li>
                            <li className="flex items-center text-sm text-slate-700">
                                <Check className="w-4 h-4 text-blue-500 mr-2 shrink-0" />
                                <span>Clean PDF exports</span>
                            </li>
                        </ul>

                        <Button
                            onClick={() => handleSelect('pack_50')}
                            disabled={!!loadingPack || currentPack === 'pack_50'}
                            className="w-full bg-white border-2 border-slate-200 text-slate-900 hover:bg-blue-50 hover:border-blue-600 hover:text-blue-600 font-bold py-4 rounded-xl transition-all relative z-10"
                        >
                            {loadingPack === 'pack_50' ? 'Processing...' : 'Get 50 Generations'}
                        </Button>
                    </div>

                    <div className="p-6 bg-slate-900 border border-emerald-500/30 flex flex-col relative overflow-hidden shadow-2xl shadow-emerald-900/20 rounded-xl transform scale-[1.02] z-10">
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-400 via-green-500 to-emerald-400"></div>
                        <div className="absolute top-0 right-0 p-4 opacity-10">
                            <Crown className="w-24 h-24 text-emerald-500" />
                        </div>
                        <div className="absolute top-4 right-4">
                            <div className="inline-flex items-center px-3 py-1 rounded-full bg-emerald-600 text-white text-xs font-bold uppercase tracking-wider shadow-lg shadow-emerald-500/20">
                                <Sparkles className="w-3 h-3 mr-1" /> Most Popular
                            </div>
                        </div>

                        <div className="mb-6 relative z-10 mt-2">
                            <h3 className="text-xl font-bold text-white mb-2">$9 Pack</h3>
                            <div className="flex items-baseline gap-1">
                                <span className="text-4xl font-extrabold text-white">$9</span>
                                <span className="text-slate-400 font-medium">One-time purchase</span>
                            </div>
                            <p className="text-slate-400 mt-2 text-sm leading-relaxed">
                                Ideal for active job search sprints.
                            </p>
                        </div>

                        <ul className="space-y-3 mb-8 flex-1 relative z-10">
                            <li className="flex items-center text-sm text-slate-300">
                                <Check className="w-4 h-4 text-emerald-500 mr-2 shrink-0" />
                                <span className="font-bold text-white">Up to {APP_CONFIG.PACKS.pack_120.generations} tailored job applications</span>
                            </li>
                            <li className="flex items-center text-sm text-slate-300">
                                <Check className="w-4 h-4 text-emerald-500 mr-2 shrink-0" />
                                <span>Includes resumes + cover letters</span>
                            </li>
                            <li className="flex items-center text-sm text-slate-300">
                                <Check className="w-4 h-4 text-emerald-500 mr-2 shrink-0" />
                                <span>Multiple templates</span>
                            </li>
                            <li className="flex items-center text-sm text-slate-300">
                                <Check className="w-4 h-4 text-emerald-500 mr-2 shrink-0" />
                                <span>Optimization insights</span>
                            </li>
                            <li className="flex items-center text-sm text-slate-300">
                                <Check className="w-4 h-4 text-emerald-500 mr-2 shrink-0" />
                                <span>Clean PDF exports</span>
                            </li>
                        </ul>

                        <Button
                            onClick={() => handleSelect('pack_120')}
                            disabled={!!loadingPack || currentPack === 'pack_120'}
                            className="w-full font-bold py-4 rounded-xl transition-all shadow-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-500/25 relative z-10"
                        >
                            {loadingPack === 'pack_120' ? 'Processing...' : 'Get 120 Generations'}
                        </Button>
                    </div>

                    <div className="p-6 bg-slate-800 border border-slate-700 flex flex-col relative overflow-hidden rounded-xl">
                        <div className="absolute top-0 right-0 p-4 opacity-5">
                            <Crown className="w-24 h-24 text-slate-400" />
                        </div>

                        <div className="mb-6 relative z-10">
                            <h3 className="text-xl font-bold text-slate-100 mb-2">$15 Pack</h3>
                            <div className="flex items-baseline gap-2 mb-1 flex-wrap">
                                <span className="text-3xl font-extrabold text-white">$15</span>
                                <span className="text-slate-400 font-medium">One-time purchase</span>
                                <span className="bg-amber-500/10 text-amber-500 border border-amber-500/20 px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wide">Best Value</span>
                            </div>
                            <p className="text-slate-400 mt-2 text-sm leading-relaxed">
                                Maximum value for sustained applications.
                            </p>
                        </div>

                        <ul className="space-y-3 mb-8 flex-1 relative z-10">
                            <li className="flex items-center text-sm text-slate-300">
                                <Check className="w-4 h-4 text-emerald-500 mr-2 shrink-0" />
                                <span className="font-bold text-slate-100">Up to {APP_CONFIG.PACKS.pack_250.generations} tailored job applications</span>
                            </li>
                            <li className="flex items-center text-sm text-slate-300">
                                <Check className="w-4 h-4 text-emerald-500 mr-2 shrink-0" />
                                <span>Includes resumes + cover letters</span>
                            </li>
                            <li className="flex items-center text-sm text-slate-300">
                                <Check className="w-4 h-4 text-emerald-500 mr-2 shrink-0" />
                                <span>Multiple templates</span>
                            </li>
                            <li className="flex items-center text-sm text-slate-300">
                                <Check className="w-4 h-4 text-emerald-500 mr-2 shrink-0" />
                                <span>Optimization insights</span>
                            </li>
                            <li className="flex items-center text-sm text-slate-300">
                                <Check className="w-4 h-4 text-emerald-500 mr-2 shrink-0" />
                                <span>Clean PDF exports</span>
                            </li>
                        </ul>

                        <Button
                            onClick={() => handleSelect('pack_250')}
                            disabled={!!loadingPack || currentPack === 'pack_250'}
                            className="w-full font-bold py-4 rounded-xl transition-all shadow-lg relative z-10 bg-slate-700 hover:bg-emerald-600 text-white border border-slate-600 hover:border-emerald-500"
                        >
                            {loadingPack === 'pack_250' ? 'Processing...' : 'Get 250 Generations'}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
