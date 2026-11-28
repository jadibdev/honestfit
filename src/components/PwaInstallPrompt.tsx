'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { X, Download } from 'lucide-react';

export default function PwaInstallPrompt() {
    const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
    const [isIos, setIsIos] = useState(false);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        // Check if already installed
        if (window.matchMedia('(display-mode: standalone)').matches) {
            return;
        }

        // Android / Chrome
        const handleBeforeInstallPrompt = (e: Event) => {
            e.preventDefault();
            setDeferredPrompt(e);
            // Check if device is mobile
            const userAgent = window.navigator.userAgent.toLowerCase();
            const isMobile = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(userAgent);

            if (isMobile) {
                setIsVisible(true);
            }
        };

        window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

        // iOS Detection
        const userAgent = window.navigator.userAgent.toLowerCase();
        const isIosDevice = /iphone|ipad|ipod/.test(userAgent);
        if (isIosDevice) {
            // Use setTimeout to avoid synchronous state update lint error
            setTimeout(() => setIsIos(true), 0);
        }

        return () => {
            window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
        };
    }, []);

    useEffect(() => {
        if (isIos) {
            const timeout = setTimeout(() => setIsVisible(true), 3000);
            return () => clearTimeout(timeout);
        }
    }, [isIos]);

    const handleInstallClick = async () => {
        if (!deferredPrompt) return;

        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;

        if (outcome === 'accepted') {
            setDeferredPrompt(null);
            setIsVisible(false);
        }
    };

    if (!isVisible) return null;

    return (
        <div className="fixed bottom-4 left-4 right-4 z-50 animate-in slide-in-from-bottom-5 fade-in duration-500">
            <div className="bg-slate-900 border border-slate-800 text-white p-4 rounded-xl shadow-2xl flex flex-col gap-3 relative">
                <button
                    onClick={() => setIsVisible(false)}
                    className="absolute top-2 right-2 text-slate-400 hover:text-white"
                >
                    <X className="w-5 h-5" />
                </button>

                <div className="flex items-center gap-3">
                    <div className="bg-blue-600 p-2 rounded-lg">
                        <Download className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <p className="font-bold text-sm">Install Honestfit</p>
                        <p className="text-xs text-slate-300">Add to home screen for a better experience</p>
                    </div>
                </div>

                {isIos ? (
                    <div className="text-xs text-slate-400 bg-slate-800 p-2 rounded-lg">
                        Tap <span className="inline-block px-1 bg-slate-700 rounded text-blue-400 font-bold">Share</span> then <span className="font-bold text-white">Add to Home Screen</span>
                    </div>
                ) : (
                    <Button
                        onClick={handleInstallClick}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold h-9 rounded-lg"
                    >
                        Install App
                    </Button>
                )}
            </div>
        </div>
    );
}
