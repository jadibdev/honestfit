import { FC } from 'react';
import { cn } from '@/lib/utils';
import { GeneratedApplication } from '@/lib/types';

interface JobDescriptionViewerProps {
    application: GeneratedApplication;
    className?: string;
}

export const JobDescriptionViewer: FC<JobDescriptionViewerProps> = ({ application, className }) => {
    return (
        <div className={cn("bg-white border border-slate-200 rounded-lg p-6 h-full overflow-y-auto", className)}>
            <div className="mb-4">
                <h3 className="text-sm font-bold uppercase text-slate-400 mb-2">Job Description</h3>
                <h2 className="text-lg font-bold text-slate-800">{application.jobTitle}</h2>
                <p className="text-sm text-slate-500">{application.companyName}</p>
            </div>

            <div className="prose prose-sm max-w-none text-slate-600">
                <p className="italic text-slate-400">Job description content will appear here...</p>
                {/* We need to actually store/pass the full JD text. Currently it might be in application.job_description */}
                <div className="whitespace-pre-wrap">{application.content && (application as any).job_description}</div>
            </div>
        </div>
    );
};
