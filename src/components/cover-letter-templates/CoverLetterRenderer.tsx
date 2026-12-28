import React from 'react';
import { ResumeContent, CoverLetterData } from '@/lib/types';
import { cn } from '@/lib/utils';

interface CoverLetterRendererProps {
    template: string;
    content: string | CoverLetterData;
    resumeData?: ResumeContent | undefined;
}

const formatDate = (dateStr?: string) => {
    if (!dateStr) return new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    try {
        const date = new Date(dateStr);
        if (isNaN(date.getTime())) return dateStr;
        return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long', day: 'numeric' }).format(date);
    } catch (e) {
        return dateStr;
    }
};

export const CoverLetterRenderer = ({ template, content, resumeData, className }: CoverLetterRendererProps & { className?: string }) => {

    // 1. Render Header (Contact Info)
    const renderHeader = () => {
        if (!resumeData) return null;
        const { firstName, lastName, email, phone, location } = resumeData.profile;
        const contactParts = [email, phone, location].filter((v): v is string => Boolean(v && v.trim()));

        switch (template) {
            case 'executive':
                return (
                    <div className="bg-emerald-50 -mx-12 -mt-12 p-12 mb-8 text-center border-b-4 border-emerald-800">
                        <h1 className="text-4xl font-serif text-emerald-900 uppercase tracking-widest mb-4 font-bold">{firstName} {lastName}</h1>
                        {contactParts.length > 0 && (
                            <div className="text-sm font-serif text-emerald-700 flex justify-center gap-4 flex-wrap uppercase tracking-wider">
                                {contactParts.map((part, i) => (
                                    <React.Fragment key={i}>
                                        {i > 0 && <span>|</span>}
                                        <span>{part}</span>
                                    </React.Fragment>
                                ))}
                            </div>
                        )}
                    </div>
                );
            case 'creative':
                return (
                    <div className="bg-slate-900 -mx-12 -mt-12 p-8 mb-8 flex justify-between items-center text-white font-mono">
                        <div>
                            <h1 className="text-2xl font-bold tracking-tighter mb-3">{firstName} {lastName}</h1>
                            <p className="text-slate-400 text-xs uppercase tracking-[0.2em]">{resumeData.profile.title || 'Creative Professional'}</p>
                        </div>
                        <div className="text-right text-xs text-slate-400 space-y-1">
                            {contactParts.map((part, i) => <p key={i}>{part}</p>)}
                        </div>
                    </div>
                );
            case 'compact': // Matches Compact Resume (Bottom Border)
                return (
                    <div className="mb-6 border-b border-slate-300 pb-4">
                        <div className="flex justify-between items-end">
                            <div>
                                <h1 className="text-3xl font-bold text-slate-900 leading-none mb-1">{firstName} {lastName}</h1>
                                {location && <p className="text-slate-500 font-medium text-sm">{location}</p>}
                            </div>
                            <div className="text-right text-xs text-slate-600 flex flex-col justify-end gap-1">
                                <div className="flex gap-3 justify-end font-medium">
                                    {[email, phone].filter(Boolean).map((part, i) => (
                                        <React.Fragment key={i}>
                                            {i > 0 && <span>|</span>}
                                            <span>{part}</span>
                                        </React.Fragment>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                );
            case 'modern':
                return (
                    <div className="mb-10 flex justify-between items-start border-l-4 border-blue-600 pl-6">
                        <div>
                            <h1 className="text-5xl font-sans font-black text-slate-900 tracking-tighter mb-2">{firstName} <span className="text-blue-600">{lastName}</span></h1>
                            {location && <p className="text-slate-500 font-medium text-lg">{location}</p>}
                        </div>
                        <div className="text-right text-sm font-semibold text-slate-600 flex flex-col gap-1">
                            {email && <span>{email}</span>}
                            {phone && <span>{phone}</span>}
                        </div>
                    </div>
                );
            case 'standard':
            default:
                return (
                    <div className="mb-8 border-b border-slate-200 pb-6">
                        <h1 className="text-3xl font-bold text-slate-800 mb-2">{firstName} {lastName}</h1>
                        {contactParts.length > 0 && (
                            <div className="text-sm text-slate-600 flex gap-3 flex-wrap items-center">
                                {contactParts.map((part, i) => (
                                    <React.Fragment key={i}>
                                        {i > 0 && <span className="text-slate-300">•</span>}
                                        <span>{part}</span>
                                    </React.Fragment>
                                ))}
                            </div>
                        )}
                    </div>
                );
        }
    };

    const getBodyStyle = () => {
        switch (template) {
            case 'executive': return 'font-serif text-slate-800 leading-loose';
            case 'modern': return 'font-sans text-slate-700 leading-relaxed';
            case 'compact': return 'font-sans text-slate-700 leading-snug';
            case 'creative': return 'font-mono text-slate-700 leading-relaxed text-sm';
            default: return 'font-sans text-slate-600 leading-relaxed';
        }
    };

    if (!content) return null;

    // 2. Render Content Body
    const renderBody = () => {
        if (typeof content === 'string') {
            return <div className={cn("whitespace-pre-wrap", getBodyStyle())}>{content}</div>;
        }

        // Structured V2 Content
        return (
            <div className={cn("space-y-6", getBodyStyle())}>
                {/* Date & Recipient */}
                <div className="mb-8">
                    <p className="mb-4">{formatDate(content.date)}</p>

                    {(content.companyName || content.companyAddressLines) && (
                        <div className="mb-6">
                            {content.companyAddressLines?.map((line, i) => (
                                <p key={i}>{line}</p>
                            ))}
                        </div>
                    )}
                </div>

                {/* Subject Line */}
                {content.subjectLine && (
                    <p className="font-bold underline mb-4">{content.subjectLine}</p>
                )}

                {/* Greeting */}
                <p>{content.greeting}</p>

                {/* Paragraphs */}
                <div className="space-y-4">
                    {content.paragraphs.map((para, i) => (
                        <p key={i} className="text-justify">{para}</p>
                    ))}
                </div>

                {/* Closing */}
                <div className="mt-8">
                    <p>{content.closing}</p>
                    <p className="mt-8 font-semibold">{content.name}</p>
                </div>
            </div>
        );
    };

    return (
        <div className={cn(
            "w-full bg-white shadow-2xl min-h-[800px] mx-auto p-12 text-base",
            "print:shadow-none print:w-full print:max-w-none",
            className
        )}>
            {renderHeader()}
            {renderBody()}
        </div>
    );
};
