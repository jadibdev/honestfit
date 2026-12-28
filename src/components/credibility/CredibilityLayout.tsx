'use client';

import { FC, useState, useEffect } from 'react';
import { BeforeResumeViewer } from './BeforeResumeViewer';
import { JobDescriptionViewer } from './JobDescriptionViewer';
import { ResultsStack } from './ResultsStack';
import { ResumePdf, ResumeTemplateType } from '@/components/pdf/ResumePdf';
import { CoverLetterRenderer } from '@/components/cover-letter-templates/CoverLetterRenderer';
import { CoverLetterPdf } from '@/components/pdf/CoverLetterPdf';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, Maximize2 } from 'lucide-react';
import Link from 'next/link';
import { GeneratedApplication } from '@/lib/types';
import dynamic from 'next/dynamic';

const PdfDownloadButton = dynamic(() => import('@/components/DownloadPdfBtn'), {
    ssr: false,
});

interface CredibilityLayoutProps {
    application: GeneratedApplication;
    applicationId: string; // for links/metadata
    isPaidUser?: boolean; // Controls template gating
    backHref?: string; // Where "Back" goes (the public /example page uses "/")
}

export const CredibilityLayout: FC<CredibilityLayoutProps> = ({ application, applicationId, isPaidUser = false, backHref = '/dashboard' }) => {
    const [selectedTemplate, setSelectedTemplate] = useState<ResumeTemplateType>('standard');
    const [activeDocument, setActiveDocument] = useState<'resume' | 'cover-letter'>('resume');

    const TEMPLATES: { id: ResumeTemplateType; label: string }[] = [
        { id: 'standard', label: 'Standard' },
        { id: 'executive', label: 'Executive' },
        { id: 'modern', label: 'Modern' },
        { id: 'compact', label: 'Compact' },
        { id: 'creative', label: 'Creative' },
    ];

    const originalText = (application.analysis as any)?.original_resume_text ||
        (application as any).original_resume_text ||
        ""; // Fallback if data structure varies

    const phraseChanges = application.analysis?.phrase_changes || [];

    // Parse Resume Content if string
    let resumeContent = application.content;
    if (typeof resumeContent === 'string') {
        try {
            resumeContent = JSON.parse(resumeContent);
        } catch (e) {
            // It's a string, might be legacy or text
        }
    }

    // Parse Cover Letter Content if string
    let coverLetterContent = application.coverLetter;
    if (typeof coverLetterContent === 'string') {
        try {
            coverLetterContent = JSON.parse(coverLetterContent);
        } catch (e) {
            // It's a string
        }
    }

    // Derived state for what to show
    // (Removed legacy Mobile Tab logic)

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col">
            {/* Header / Nav */}
            <header className="bg-white border-b border-slate-200 sticky top-0 z-20 shadow-sm">
                <div className="max-w-[1600px] mx-auto px-4 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Link href={backHref}>
                            <Button variant="ghost" size="sm" className="text-slate-500">
                                <ArrowLeft className="w-4 h-4 mr-1" />
                                Back
                            </Button>
                        </Link>
                        <div className="hidden md:block">
                            <h1 className="font-bold text-slate-800">{application.jobTitle}</h1>
                            <p className="text-xs text-slate-500">{application.companyName}</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <PdfDownloadButton
                            document={
                                activeDocument === 'resume'
                                    ? <ResumePdf content={resumeContent} template={selectedTemplate} />
                                    : <CoverLetterPdf content={coverLetterContent} resumeData={resumeContent} template={selectedTemplate} />
                            }
                            fileName={(() => {
                                const safeCompany = (application.companyName || 'Application').replace(/[^\w\-]+/g, '_').replace(/^_+|_+$/g, '') || 'Application';
                                return activeDocument === 'resume'
                                    ? `Honestfit_${safeCompany}_Resume.pdf`
                                    : `Honestfit_${safeCompany}_CoverLetter.pdf`;
                            })()}
                            label="Download for free"
                        />
                    </div>
                </div>
            </header>

            {/* Main Content Grid */}
            <main className="flex-1 max-w-[1600px] mx-auto w-full p-4 lg:p-6 h-[calc(100vh-64px)] overflow-hidden">
                {/* Desktop: Simplified 2-Column Layout (Resume + Validation) */}
                <div className="hidden lg:grid grid-cols-12 gap-6 h-full">

                    {/* Main Column: Optimized Resume (Span 8) */}
                    <div className="col-span-8 flex flex-col h-full gap-4">

                        {/* Document Tabs */}
                        <div className="flex gap-2">
                            <button
                                onClick={() => setActiveDocument('resume')}
                                className={`px-4 py-2 rounded-lg font-bold text-sm transition-all ${activeDocument === 'resume'
                                    ? 'bg-white text-emerald-700 shadow-sm ring-1 ring-slate-200'
                                    : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100'
                                    }`}
                            >
                                Resume
                            </button>
                            <button
                                onClick={() => setActiveDocument('cover-letter')}
                                className={`px-4 py-2 rounded-lg font-bold text-sm transition-all ${activeDocument === 'cover-letter'
                                    ? 'bg-white text-emerald-700 shadow-sm ring-1 ring-slate-200'
                                    : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100'
                                    }`}
                            >
                                Cover Letter
                            </button>
                        </div>

                        <div className="flex-1 bg-white rounded-lg border border-slate-200 overflow-hidden relative flex flex-col">
                            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-emerald-50/30">
                                <h2 className="text-sm font-bold text-emerald-700 uppercase">
                                    MACHINE-READY & TAILORED
                                </h2>
                                <div className="flex gap-2">
                                    {TEMPLATES.map(t => {
                                        const isPremium = t.id !== 'standard';
                                        const disabled = isPremium && !isPaidUser;
                                        
                                        return (
                                        <button
                                            key={t.id}
                                            onClick={() => {
                                                if (!disabled) setSelectedTemplate(t.id);
                                            }}
                                            disabled={disabled}
                                            className={`px-3 py-1 rounded-full text-xs font-medium transition-colors border ${disabled 
                                                    ? 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed opacity-60' 
                                                    : selectedTemplate === t.id
                                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                                    : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300'
                                                }`}
                                        >
                                            {t.label}
                                            {disabled && ' (Paid pack)'}
                                        </button>
                                        );
                                    })}
                                </div>
                            </div>
                            <div className="flex-1 bg-slate-100 relative overflow-hidden">
                                <div className="absolute inset-0 overflow-y-auto p-4 flex justify-center">
                                    <div className="w-full max-w-[210mm] shadow-lg origin-top bg-white min-h-[500px]">
                                        {activeDocument === 'resume' ? (
                                            /* Using ResumeRenderer via Wrapper */
                                            <ResumeRendererWrapper content={resumeContent} template={selectedTemplate} />
                                        ) : (
                                            /* Cover Letter Renderer */
                                            <CoverLetterRendererWrapper
                                                content={coverLetterContent}
                                                resumeData={resumeContent}
                                                template={selectedTemplate}
                                            />
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Sidebar: Results & Analysis (Span 4) */}
                    <div className="col-span-4 h-full flex flex-col gap-6 overflow-hidden">
                        <div className="flex-1 min-h-0">
                            <ResultsStack
                                application={application}
                                className="h-full"
                            />
                        </div>
                    </div>
                </div>

                {/* Mobile: Stacked View (Optimized) */}
                <div className="lg:hidden flex flex-col h-full overflow-y-auto bg-slate-50">

                    {/* 1. Document Toggle (Segmented Control) */}
                    <div className="sticky top-0 z-10 bg-slate-50/95 backdrop-blur-sm px-4 py-3">
                        <div className="flex p-1 bg-slate-200/50 rounded-lg">
                            <button
                                onClick={() => setActiveDocument('resume')}
                                className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${activeDocument === 'resume'
                                    ? 'bg-white text-emerald-700 shadow-sm'
                                    : 'text-slate-500 hover:text-slate-700'
                                    }`}
                            >
                                Resume
                            </button>
                            <button
                                onClick={() => setActiveDocument('cover-letter')}
                                className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${activeDocument === 'cover-letter'
                                    ? 'bg-white text-emerald-700 shadow-sm'
                                    : 'text-slate-500 hover:text-slate-700'
                                    }`}
                            >
                                Cover Letter
                            </button>
                        </div>

                        {/* 2. Template List (Horizontal Scroll) */}
                        <div className="mt-3 flex gap-2 overflow-x-auto pb-1 no-scrollbar mask-gradient-right">
                            {TEMPLATES.map(t => {
                                const isPremium = t.id !== 'standard';
                                const disabled = isPremium && !isPaidUser;
                                
                                return (
                                <button
                                    key={t.id}
                                    onClick={() => {
                                        if (!disabled) setSelectedTemplate(t.id);
                                    }}
                                    disabled={disabled}
                                    className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${disabled 
                                        ? 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed opacity-60' 
                                        : selectedTemplate === t.id
                                        ? 'bg-emerald-600 text-white border-emerald-600'
                                        : 'bg-white text-slate-600 border-slate-200'
                                        }`}
                                >
                                    {t.label}
                                    {disabled && ' (Paid pack)'}
                                </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Mobile: Stacked View (Optimized) */}
                    <div className="flex flex-col gap-6 p-4">
                        {/* 3. Document Renderer */}
                        <div className="shadow-sm rounded-lg overflow-hidden border border-slate-200 bg-white">
                            {/* Horizontal scroll container for mobile resume */}
                            <div className="overflow-x-auto w-full">
                                <div className="min-w-[210mm]"> {/* Ensure full A4 width for horizontal scrolling */}
                                    {activeDocument === 'resume' ? (
                                        <ResumeRendererWrapper content={resumeContent} template={selectedTemplate} />
                                    ) : (
                                        <CoverLetterRendererWrapper
                                            content={coverLetterContent}
                                            resumeData={resumeContent}
                                            template={selectedTemplate}
                                        />
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* 4. Results & Analysis (Only for Resume currently, or both if needed) */}
                        {/* Always show analysis if available, it applies to the 'Role' match mostly */}
                        <div className="space-y-4">
                            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider px-1">
                                Analysis Results
                            </h3>
                            {/* Force height to auto so it doesn't get cut off in flex container */}
                            <div className="h-auto">
                                <ResultsStack
                                    application={application}
                                    className="h-auto" // Override strict height for mobile scrolling
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

// Start Helper Components
import { ResumeRenderer } from '@/components/resume-templates/ResumeRenderer';

const ResumeRendererWrapper = ({ content, template }: { content: any, template: string }) => {
    return (
        <div className="bg-white min-h-[1000px]">
            <ResumeRenderer content={content} template={template} />
        </div>
    );
}

const CoverLetterRendererWrapper = ({ content, resumeData, template }: { content: any, resumeData: any, template: string }) => {
    return (
        <div className="bg-white min-h-[1000px]">
            <CoverLetterRenderer
                content={content}
                resumeData={resumeData}
                template={template}
            />
        </div>
    );
}
