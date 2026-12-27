'use client';

import { ChangeEvent } from 'react';

type JobDescriptionInputProps = {
    value: string;
    onChange: (value: string) => void;
};

export default function JobDescriptionInput({ value, onChange }: JobDescriptionInputProps) {
    const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
        onChange(e.target.value);
        adjustHeight(e.target);
    };

    const adjustHeight = (element: HTMLTextAreaElement) => {
        element.style.height = 'auto';
        element.style.height = element.scrollHeight + 'px';
    };

    const handlePaste = async () => {
        try {
            const text = await navigator.clipboard.readText();
            if (text) {
                onChange(text);
                // We need to wait for render to adjust height, or use ref. 
                // Simple hack: set timeout to find the textarea
                setTimeout(() => {
                    const textarea = document.getElementById('job-description-textarea') as HTMLTextAreaElement;
                    if (textarea) adjustHeight(textarea);
                }, 0);
            }
        } catch (err) {
            console.error('Failed to read clipboard', err);
        }
    };

    return (
        <div className="w-full">
            <label className="block text-sm font-medium text-slate-700 mb-2">
                Paste the job description
            </label>
            <div className="relative">
                <textarea
                    id="job-description-textarea"
                    value={value}
                    onChange={handleChange}
                    placeholder="Paste the full job description here..."
                    className="w-full min-h-[150px] rounded-xl border border-slate-300 px-4 py-3 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200 resize-none transition-all pb-10" // Added pb-10 for button space
                    style={{ overflow: 'hidden' }}
                />

                {/* Mobile Paste Button (Visible when empty) */}
                {!value && (
                    <button
                        onClick={handlePaste}
                        type="button"
                        className="md:hidden absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-emerald-50 text-emerald-700 px-4 py-2 rounded-full font-medium text-sm border border-emerald-200 shadow-sm hover:bg-emerald-100 transition-colors flex items-center gap-2"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="8" height="4" x="8" y="2" rx="1" ry="1" /><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /></svg>
                        Paste from Clipboard
                    </button>
                )}
                <div className="absolute bottom-3 right-3 text-xs text-slate-400 pointer-events-none">
                    {value.length > 0 ? `${value.length} chars` : ''}
                </div>
            </div>
        </div>
    );
}
