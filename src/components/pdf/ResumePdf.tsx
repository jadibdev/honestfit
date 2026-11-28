
import React from 'react';
import { Document } from '@react-pdf/renderer';
import { ResumeData } from '@/lib/types';
import { StandardResume } from './resumes/StandardResume';
import { ExecutiveResume } from './resumes/ExecutiveResume';
import { ModernResume } from './resumes/ModernResume';
import { CompactResume } from './resumes/CompactResume';
import { CreativeResume } from './resumes/CreativeResume';

export type ResumeTemplateType = 'standard' | 'executive' | 'modern' | 'compact' | 'creative';

interface ResumePdfProps {
    content: string | ResumeData;
    template?: ResumeTemplateType;
}

export const ResumePdf = ({ content, template = 'standard' }: ResumePdfProps) => {
    // Legacy String Handling
    if (typeof content === 'string') {
        // Create a synthetic V2 object to reuse the Standard or Executive logic?
        // No, for legacy strings we likely just want a basic fallback to avoid breaking.
        // But "StandardResume" expects structured data.
        // Let's wrap legacy string in a basic object if possible, or just fail gracefully.
        // Actually, let's keep a Basic text fallback for legacy.
        return (
            <Document>
                <StandardResume data={mockDataFromString(content)} />
            </Document>
        );
    }

    // Structured V2
    return (
        <Document>
            {template === 'executive' && <ExecutiveResume data={content} />}
            {template === 'modern' && <ModernResume data={content} />}
            {template === 'compact' && <CompactResume data={content} />}
            {template === 'creative' && <CreativeResume data={content} />}
            {(template === 'standard' || !template) && <StandardResume data={content} />}
        </Document>
    );
};

// Helper: Convert legacy string to minimal V2 object to prevent crashes
// This allows old resumes to still render in the new system (albeit poorly)
function mockDataFromString(text: string): ResumeData {
    return {
        profile: {
            firstName: 'Resume',
            lastName: 'Preview',
            email: '',
            location: '',
            summary: text,
        },
        experience: [],
        education: [],
        skills: []
    };
}
